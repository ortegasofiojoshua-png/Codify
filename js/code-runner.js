/*
==========================================================
 CODIFY - JUDGE0 CODE RUNNER
 File: js/code-runner.js

 Compatible with the current Codify app.js and storage.js.

 FEATURES
 1. Judge0 execution for C, Java, and JavaScript
 2. Custom stdin for exercises and challenges
 3. Submission-token polling and execution diagnostics
 4. Exercise expected-output checking
 5. Submission history + points/progress integration
 6. Programming challenge test-case evaluation
 7. Duplicate execution prevention and button states
 8. Dashboard/progress refresh after saved submissions

 IMPORTANT
 - HTML/CSS is not executable through this Judge0 configuration.
 - Client-side expected-output checks are suitable for a prototype,
   not secure grading. Keep hidden test data on a server in production.
==========================================================
*/

const CodifyCodeRunner = (() => {
  "use strict";

  // --------------------------------------------------------
  // 1. CONFIGURATION
  // --------------------------------------------------------

  const CONFIG = Object.freeze({
    API_URL: "https://ce.judge0.com",
    MAX_POLL_ATTEMPTS: 30,
    POLL_INTERVAL: 1000,
    CPU_TIME_LIMIT: 2,
    MEMORY_LIMIT: 128000,
  });

  // Judge0 CE language IDs.
  const LANGUAGE_IDS = Object.freeze({
    c: 50,
    java: 62,
    javascript: 63,
  });

  let isExecuting = false;
  let initialized = false;

  // --------------------------------------------------------
  // 2. DOM HELPERS
  // --------------------------------------------------------

  function getElement(id) {
    return typeof document !== "undefined" ? document.getElementById(id) : null;
  }

  function getOutputConsole() {
    return getElement("exerciseOutput");
  }

  function getChallengeOutput() {
    return getElement("challengeOutput");
  }

  function getRunButton() {
    return getElement("runExerciseCode");
  }

  function getSubmitButton() {
    return getElement("submitExerciseCode");
  }

  function displayMessage(element, message, type = "normal") {
    if (!element) {
      console.warn("Codify output element was not found.", message);
      return;
    }

    element.className = "exercise-output";

    if (type === "error") {
      element.classList.add("error");
    }

    if (type === "success") {
      element.classList.add("success");
    }

    element.textContent = String(message ?? "");
  }

  function displayOutput(message, type = "normal") {
    displayMessage(getOutputConsole(), message, type);
  }

  function displayChallengeOutput(message, type = "normal") {
    displayMessage(getChallengeOutput(), message, type);
  }

  // --------------------------------------------------------
  // 3. BUTTON STATES
  // --------------------------------------------------------

  function setButtonLoading(button, loading, originalHTML) {
    if (!button) return;

    button.disabled = Boolean(loading);

    if (loading) {
      button.innerHTML =
        '<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>Processing...';
    } else if (originalHTML !== undefined) {
      button.innerHTML = originalHTML;
    }
  }

  function setChallengeButtonsDisabled(disabled) {
    const run = getElement("runChallengeCode");
    const submit = getElement("submitChallengeCode");

    if (run) run.disabled = Boolean(disabled);
    if (submit) submit.disabled = Boolean(disabled);
  }

  // --------------------------------------------------------
  // 4. LANGUAGE + INPUT NORMALIZATION
  // --------------------------------------------------------

  function getLanguageId(language) {
    const normalized = String(language || "")
      .trim()
      .toLowerCase();

    return LANGUAGE_IDS[normalized] || null;
  }

  function getInputValue(data, owner) {
    // app.js dispatches `stdin` from the textarea.
    // `input` and `stdin` are also accepted in saved exercise/test-case data.

    if (data && data.stdin !== undefined && data.stdin !== null) {
      return String(data.stdin);
    }

    if (owner && owner.stdin !== undefined && owner.stdin !== null) {
      return String(owner.stdin);
    }

    if (owner && owner.input !== undefined && owner.input !== null) {
      return String(owner.input);
    }

    return "";
  }

  function normalizeOutput(value) {
    return String(value ?? "")
      .replace(/\r\n/g, "\n")
      .replace(/\r/g, "\n")
      .trim();
  }

  function getExpectedOutput(testCase) {
    if (!testCase || typeof testCase !== "object") {
      return undefined;
    }

    if (testCase.expectedOutput !== undefined) {
      return testCase.expectedOutput;
    }

    if (testCase.expected !== undefined) {
      return testCase.expected;
    }

    if (testCase.output !== undefined) {
      return testCase.output;
    }

    return undefined;
  }

  // --------------------------------------------------------
  // 5. JUDGE0 API
  // --------------------------------------------------------

  async function readApiError(response, fallback) {
    let message = fallback;

    try {
      const body = await response.json();

      message = body.error || body.message || body.detail || message;
    } catch (_error) {
      // Response was not JSON; retain the fallback.
    }

    return message;
  }

  async function createSubmission(sourceCode, languageId, stdin = "") {
    if (typeof fetch !== "function") {
      throw new Error("This browser does not support the Fetch API.");
    }

    const response = await fetch(
      `${CONFIG.API_URL}/submissions/?base64_encoded=false&wait=false`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          source_code: sourceCode,
          language_id: languageId,
          stdin: String(stdin ?? ""),
          cpu_time_limit: CONFIG.CPU_TIME_LIMIT,
          memory_limit: CONFIG.MEMORY_LIMIT,
        }),
      },
    );

    if (!response.ok) {
      throw new Error(
        await readApiError(response, `Judge0 API error (${response.status}).`),
      );
    }

    const payload = await response.json();

    if (!payload || !payload.token) {
      throw new Error("Judge0 did not return a submission token.");
    }

    return payload.token;
  }

  async function getSubmissionResult(token) {
    const fields = [
      "stdout",
      "stderr",
      "compile_output",
      "message",
      "status",
      "time",
      "memory",
    ].join(",");

    const response = await fetch(
      `${CONFIG.API_URL}/submissions/${encodeURIComponent(token)}?base64_encoded=false&fields=${fields}`,
    );

    if (!response.ok) {
      throw new Error(
        await readApiError(
          response,
          `Unable to retrieve execution result (${response.status}).`,
        ),
      );
    }

    return response.json();
  }

  async function waitForResult(token) {
    for (let attempt = 0; attempt < CONFIG.MAX_POLL_ATTEMPTS; attempt += 1) {
      await new Promise((resolve) => setTimeout(resolve, CONFIG.POLL_INTERVAL));

      const result = await getSubmissionResult(token);
      const statusId = result?.status?.id;

      // Judge0 status 1 = In Queue; 2 = Processing.
      if (statusId === 1 || statusId === 2) {
        continue;
      }

      if (statusId === undefined || statusId === null) {
        throw new Error(
          "Judge0 returned a result without an execution status.",
        );
      }

      return result;
    }

    throw new Error(
      "Execution timed out while waiting for Judge0. Please try again.",
    );
  }

  // --------------------------------------------------------
  // 6. RESULT FORMATTING
  // --------------------------------------------------------

  function formatResult(result) {
    if (!result) {
      return "No execution result was returned.";
    }

    const status = result.status?.description || "Unknown";

    const sections = [];

    const stdout = String(result.stdout ?? "");
    const compileError = String(result.compile_output ?? "");
    const stderr = String(result.stderr ?? "");
    const message = String(result.message ?? "");

    if (stdout.trim()) {
      sections.push(`PROGRAM OUTPUT:\n${stdout}`);
    }

    if (compileError.trim()) {
      sections.push(`COMPILATION ERROR:\n${compileError}`);
    }

    if (stderr.trim()) {
      sections.push(`RUNTIME ERROR:\n${stderr}`);
    }

    if (message.trim() && !sections.length) {
      sections.push(message);
    }

    if (!sections.length) {
      sections.push(status);
    }

    sections.push(`Execution Status: ${status}`);

    if (result.time !== null && result.time !== undefined) {
      sections.push(`Execution Time: ${result.time} seconds`);
    }

    if (result.memory !== null && result.memory !== undefined) {
      sections.push(`Memory Used: ${result.memory} KB`);
    }

    return sections.join("\n\n");
  }

  function validateExecutionData(data, kind) {
    const owner = kind === "challenge" ? data?.challenge : data?.exercise;

    if (!owner) {
      return {
        error: `Unable to identify the current ${kind}.`,
      };
    }

    const languageId = getLanguageId(owner.language);

    if (!languageId) {
      return {
        error:
          "This programming language is not supported by Judge0. Supported languages: Java, C, and JavaScript. HTML/CSS preview is separate.",
      };
    }

    if (typeof data.sourceCode !== "string" || !data.sourceCode.trim()) {
      return {
        error: "Please write some code before running your program.",
      };
    }

    return {
      owner,
      languageId,
    };
  }

  // --------------------------------------------------------
  // 7. EXERCISE EXECUTION
  // --------------------------------------------------------

  async function executeCode(data, isSubmission = false) {
    if (isExecuting) {
      displayOutput(
        "A code execution is already in progress. Please wait.",
        "error",
      );

      return null;
    }

    const validation = validateExecutionData(data, "exercise");

    if (validation.error) {
      displayOutput(validation.error, "error");
      return null;
    }

    const { owner: exercise, languageId } = validation;

    const activeButton = isSubmission ? getSubmitButton() : getRunButton();

    const inactiveButton = isSubmission ? getRunButton() : getSubmitButton();

    const originalHTML = isSubmission
      ? '<i class="bi bi-check-circle me-1"></i> Submit Answer'
      : '<i class="bi bi-play-fill me-1"></i> Run Code';

    isExecuting = true;

    try {
      if (inactiveButton) {
        inactiveButton.disabled = true;
      }

      setButtonLoading(activeButton, true, originalHTML);

      displayOutput("Submitting your code to Judge0...\nPlease wait.");

      // IMPORTANT FIX:
      // Use the stdin dispatched by app.js.
      // The old file referenced an undeclared testCase.

      const stdin = getInputValue(data, exercise);

      const token = await createSubmission(data.sourceCode, languageId, stdin);

      displayOutput("Code submitted. Waiting for execution results...");

      const result = await waitForResult(token);

      displayOutput(
        formatResult(result),
        result.status?.id === 3 ? "success" : "error",
      );

      return result;
    } catch (error) {
      console.error("Codify Code Runner:", error);

      displayOutput(
        `EXECUTION ERROR\n\n${error.message}\n\nCheck your internet connection or try again later.`,
        "error",
      );

      return null;
    } finally {
      setButtonLoading(activeButton, false, originalHTML);

      if (inactiveButton) {
        inactiveButton.disabled = false;
      }

      isExecuting = false;
    }
  }

  // --------------------------------------------------------
  // 8. SUBMISSION HISTORY + PROGRESS REFRESH
  // --------------------------------------------------------

  function refreshStudentProgress() {
    // These functions are defined in app.js.
    // Guard each one so the runner remains usable
    // if a dashboard section is not present.

    const refreshers = [
      "initializeDashboardStatistics",
      "initializeProgressOverview",
      "initializeEnhancedProgressTracker",
      "initializeRecentActivity",
      "initializeAchievements",
      "initializeAdminStatistics",
    ];

    refreshers.forEach((functionName) => {
      try {
        const refreshFunction = window[functionName];

        if (typeof refreshFunction === "function") {
          refreshFunction();
        }
      } catch (error) {
        console.warn(`Unable to refresh ${functionName}:`, error);
      }
    });
  }

  function saveSubmission(exercise, result, isCorrect) {
    if (
      typeof CodifyStorage === "undefined" ||
      typeof CodifyStorage.recordSubmission !== "function"
    ) {
      console.error("CodifyStorage.recordSubmission() is unavailable.");

      return null;
    }

    if (
      typeof currentCodifyUser === "undefined" ||
      !currentCodifyUser ||
      !currentCodifyUser.userId
    ) {
      console.error("Unable to identify the current student.");

      return null;
    }

    const submission = {
      submissionId: `SUB-${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 8)}`,

      language: exercise.language,

      submittedAt: new Date().toISOString(),

      executionStatus: result?.status?.description || "Unknown",

      executionTime: result?.time ?? null,

      memoryUsed: result?.memory ?? null,

      stdout: result?.stdout ?? "",

      stderr: result?.stderr ?? "",

      compileOutput: result?.compile_output ?? "",
    };

    const record = CodifyStorage.recordSubmission(
      currentCodifyUser.userId,
      exercise,
      submission,
      Boolean(isCorrect),
    );

    if (!record || !record.success) {
      console.error(
        "Unable to save submission or update student progress.",
        record?.message,
      );

      return null;
    }

    refreshStudentProgress();

    return record;
  }

  // --------------------------------------------------------
  // 9. EXERCISE ANSWER CHECKING
  // --------------------------------------------------------

  async function submitExercise(data) {
    const result = await executeCode(data, true);

    if (!result) {
      return null;
    }

    const exercise = data.exercise;

    const executionSucceeded = result.status?.id === 3;

    // Record a real Judge0 attempt even if
    // compilation/runtime failed.

    if (!executionSucceeded) {
      const record = saveSubmission(exercise, result, false);

      displayOutput(
        `${formatResult(result)}\n\nYour submission was recorded as unsuccessful.${
          record ? "" : " Progress history could not be saved."
        }`,
        "error",
      );

      return {
        success: false,
        result,
        record,
      };
    }

    const expectedOutput = exercise.expectedOutput;

    if (
      expectedOutput === undefined ||
      expectedOutput === null ||
      expectedOutput === ""
    ) {
      displayOutput(
        `${formatResult(result)}\n\nThe program executed successfully, but this exercise has no expected output configured. No completion points were awarded.`,
        "normal",
      );

      return {
        success: false,
        result,
        reason: "missing_expected_output",
      };
    }

    const actualOutput = normalizeOutput(result.stdout);

    const correctOutput = normalizeOutput(expectedOutput);

    const isCorrect = actualOutput === correctOutput;

    const record = saveSubmission(exercise, result, isCorrect);

    if (isCorrect) {
      let message = `${formatResult(result)}\n\nCORRECT ANSWER!\nYour solution matches the expected output.`;

      if (record?.completedNow) {
        message += `\n\nYou earned ${record.pointsEarned} points!`;
      } else if (record?.alreadyCompleted) {
        message +=
          "\n\nYou have already completed this exercise. No additional points were awarded.";
      }

      if (!record) {
        message += "\n\nWarning: progress could not be saved.";
      }

      displayOutput(message, "success");
    } else {
      displayOutput(
        `${formatResult(result)}\n\nINCORRECT ANSWER\nYour output does not match the expected output.\n\nExpected Output:\n${correctOutput}`,
        "error",
      );
    }

    return {
      success: isCorrect,
      result,
      record,
    };
  }

  // --------------------------------------------------------
  // 10. PROGRAMMING CHALLENGE HELPERS
  // --------------------------------------------------------

  function getChallengePeriodForRunner(challenge) {
    const now = new Date();

    const type = String(
      challenge?.type || challenge?.period || "",
    ).toLowerCase();

    if (type === "daily") {
      return [
        now.getFullYear(),
        String(now.getMonth() + 1).padStart(2, "0"),
        String(now.getDate()).padStart(2, "0"),
      ].join("-");
    }

    if (type === "weekly") {
      const monday = new Date(now);

      const day = monday.getDay();

      monday.setDate(monday.getDate() - (day === 0 ? 6 : day - 1));

      return [
        monday.getFullYear(),
        String(monday.getMonth() + 1).padStart(2, "0"),
        String(monday.getDate()).padStart(2, "0"),
      ].join("-");
    }

    return "available";
  }

  function setChallengeBusy(busy) {
    setChallengeButtonsDisabled(busy);
  }

  async function executeChallenge(data) {
    if (isExecuting) {
      displayChallengeOutput(
        "A code execution is already in progress. Please wait.",
        "error",
      );

      return null;
    }

    const validation = validateExecutionData(data, "challenge");

    if (validation.error) {
      displayChallengeOutput(validation.error, "error");

      return null;
    }

    const { owner: challenge, languageId } = validation;

    isExecuting = true;

    setChallengeBusy(true);

    try {
      displayChallengeOutput(
        "Submitting your challenge code to Judge0...\nPlease wait.",
      );

      const stdin = getInputValue(data, challenge);

      const token = await createSubmission(data.sourceCode, languageId, stdin);

      const result = await waitForResult(token);

      displayChallengeOutput(
        formatResult(result),
        result.status?.id === 3 ? "success" : "error",
      );

      return result;
    } catch (error) {
      console.error("Codify Challenge Runner:", error);

      displayChallengeOutput(
        `CHALLENGE EXECUTION ERROR\n\n${error.message}`,
        "error",
      );

      return null;
    } finally {
      setChallengeBusy(false);

      isExecuting = false;
    }
  }

  // --------------------------------------------------------
  // 11. CHALLENGE SUBMISSION + TEST CASE EVALUATION
  // --------------------------------------------------------

  async function submitChallenge(data) {
    if (isExecuting) {
      displayChallengeOutput(
        "A code execution is already in progress. Please wait.",
        "error",
      );

      return null;
    }

    const validation = validateExecutionData(data, "challenge");

    if (validation.error) {
      displayChallengeOutput(validation.error, "error");

      return null;
    }

    const { owner: challenge, languageId } = validation;

    const testCases = Array.isArray(challenge.testCases)
      ? challenge.testCases
      : [];

    if (!testCases.length) {
      displayChallengeOutput(
        "No test cases are configured for this challenge.",
        "error",
      );

      return null;
    }

    if (
      typeof CodifyStorage === "undefined" ||
      typeof CodifyStorage.recordChallengeCompletion !== "function"
    ) {
      displayChallengeOutput(
        "Challenge storage is unavailable. Completion cannot be saved.",
        "error",
      );

      return null;
    }

    if (
      typeof currentCodifyUser === "undefined" ||
      !currentCodifyUser ||
      !currentCodifyUser.userId
    ) {
      displayChallengeOutput(
        "Please log in again before submitting a challenge.",
        "error",
      );

      return null;
    }

    isExecuting = true;

    setChallengeBusy(true);

    try {
      let passedCount = 0;
      let validCaseCount = 0;

      const feedback = [];

      displayChallengeOutput(`Running ${testCases.length} test case(s)...`);

      for (let index = 0; index < testCases.length; index += 1) {
        const testCase = testCases[index];

        const expectedOutput = getExpectedOutput(testCase);

        if (expectedOutput === undefined || expectedOutput === null) {
          feedback.push(
            `Test Case ${index + 1}: INVALID - expected output is missing.`,
          );

          continue;
        }

        validCaseCount += 1;

        const stdin = getInputValue(testCase, testCase);

        const token = await createSubmission(
          data.sourceCode,
          languageId,
          stdin,
        );

        const result = await waitForResult(token);

        const actualOutput = normalizeOutput(result.stdout);

        const expected = normalizeOutput(expectedOutput);

        const passed = result.status?.id === 3 && actualOutput === expected;

        if (passed) {
          passedCount += 1;

          feedback.push(`Test Case ${index + 1}: PASSED`);
        } else {
          feedback.push(`Test Case ${index + 1}: FAILED`);

          if (!testCase.hidden) {
            feedback.push(`Expected: ${expected}`);

            feedback.push(`Actual: ${actualOutput}`);
          }

          if (result.status?.id !== 3) {
            feedback.push(
              `Execution Status: ${result.status?.description || "Unknown"}`,
            );

            if (result.compile_output) {
              feedback.push(`Compile Error:\n${result.compile_output}`);
            }

            if (result.stderr) {
              feedback.push(`Runtime Error:\n${result.stderr}`);
            }

            if (result.message) {
              feedback.push(`Message:\n${result.message}`);
            }
          }
        }

        displayChallengeOutput(
          `${feedback.join("\n")}\n\nProgress: ${index + 1}/${testCases.length}`,
          passed ? "normal" : "error",
        );
      }

      // A challenge cannot pass if any configured
      // test case is malformed.

      const allPassed =
        validCaseCount === testCases.length && passedCount === testCases.length;

      if (!allPassed) {
        displayChallengeOutput(
          `CHALLENGE NOT COMPLETED\n\n${passedCount}/${testCases.length} test cases passed.\n\n${feedback.join("\n")}`,
          "error",
        );

        return {
          success: false,
          passedCount,
          totalCount: testCases.length,
        };
      }

      const period = getChallengePeriodForRunner(challenge);

      const record = CodifyStorage.recordChallengeCompletion(
        currentCodifyUser.userId,
        challenge,
        period,
      );

      if (!record || !record.success) {
        displayChallengeOutput(
          `All test cases passed, but completion could not be saved.\n${
            record?.message || "Please check browser storage."
          }`,
          "error",
        );

        return (
          record || {
            success: false,
          }
        );
      }

      let message = `CHALLENGE COMPLETED!\n\nAll ${testCases.length} test cases passed.\n\n`;

      if (record.alreadyCompleted) {
        message +=
          "Already completed for this period. No additional points were awarded.";
      } else {
        message += `You earned ${record.pointsEarned} points!\nTotal Points: ${record.totalPoints}`;
      }

      displayChallengeOutput(message, "success");

      refreshStudentProgress();

      try {
        if (typeof window.renderProgrammingChallenges === "function") {
          window.renderProgrammingChallenges();
        }
      } catch (error) {
        console.warn("Unable to refresh programming challenge list:", error);
      }

      return record;
    } catch (error) {
      console.error("Challenge submission error:", error);

      displayChallengeOutput(
        `CHALLENGE SUBMISSION ERROR\n\n${error.message}`,
        "error",
      );

      return null;
    } finally {
      setChallengeBusy(false);

      isExecuting = false;
    }
  }

  // --------------------------------------------------------
  // 12. EVENT LISTENERS
  // --------------------------------------------------------

  function initialize() {
    if (initialized || typeof window === "undefined") {
      return;
    }

    initialized = true;

    window.addEventListener("codify:run", (event) => {
      executeCode(event.detail, false);
    });

    window.addEventListener("codify:submit", (event) => {
      submitExercise(event.detail);
    });

    window.addEventListener("codify:run-challenge", (event) => {
      executeChallenge(event.detail);
    });

    window.addEventListener("codify:submit-challenge", (event) => {
      submitChallenge(event.detail);
    });

    console.log("Codify Judge0 Code Runner initialized.");
  }

  return Object.freeze({
    initialize,
    executeCode,
    submitExercise,
    executeChallenge,
    submitChallenge,
    getLanguageId,
    normalizeOutput,
    formatResult,

    get isExecuting() {
      return isExecuting;
    },
  });
})();

CodifyCodeRunner.initialize();
