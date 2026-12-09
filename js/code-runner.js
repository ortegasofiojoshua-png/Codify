/*
==========================================================
 CODIFY - JUDGE0 CODE RUNNER
 File: code-runner.js

 FEATURES:
 1. Judge0 API connection
 2. Java, C, and JavaScript execution
 3. Submission token polling
 4. Program output and error handling
 5. Exercise answer checking
 6. Submission history integration
 7. Student progress and points integration
 8. Duplicate execution prevention
==========================================================
*/

const CodifyCodeRunner = (() => {
  // =========================================
  // 1. CONFIGURATION
  // =========================================

  const CONFIG = {
    API_URL: "https://ce.judge0.com",
    MAX_POLL_ATTEMPTS: 25,
    POLL_INTERVAL: 1000,
    CPU_TIME_LIMIT: 2,
    MEMORY_LIMIT: 128000,
  };

  const LANGUAGE_IDS = {
    c: 50,
    java: 62,
    javascript: 63,
  };

  // Prevent simultaneous executions
  let isExecuting = false;

  // =========================================
  // 2. DOM ELEMENTS
  // =========================================

  function getOutputConsole() {
    return document.getElementById("exerciseOutput");
  }

  function getRunButton() {
    return document.getElementById("runExerciseCode");
  }

  function getSubmitButton() {
    return document.getElementById("submitExerciseCode");
  }

  // =========================================
  // 3. OUTPUT DISPLAY
  // =========================================

  function displayOutput(message, type = "normal") {
    const output = getOutputConsole();

    if (!output) return;

    output.className = "exercise-output";

    if (type === "error") {
      output.classList.add("error");
    }

    if (type === "success") {
      output.classList.add("success");
    }

    output.textContent = message;
  }

  // =========================================
  // 4. BUTTON LOADING STATE
  // =========================================

  function setButtonLoading(button, loading, originalText) {
    if (!button) return;

    button.disabled = loading;

    if (loading) {
      button.innerHTML = `
        <span class="spinner-border spinner-border-sm me-2"
          role="status"></span>
        Processing...
      `;
    } else {
      button.innerHTML = originalText;
    }
  }

  // =========================================
  // 5. NORMALIZE LANGUAGE
  // =========================================

  function getLanguageId(language) {
    const normalized = String(language || "")
      .toLowerCase()
      .trim();

    return LANGUAGE_IDS[normalized] || null;
  }

  // =========================================
  // 6. CREATE JUDGE0 SUBMISSION
  // =========================================

  async function createSubmission(sourceCode, languageId, stdin) {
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
          stdin: stdin || "",
          cpu_time_limit: CONFIG.CPU_TIME_LIMIT,
          memory_limit: CONFIG.MEMORY_LIMIT,
        }),
      },
    );

    if (!response.ok) {
      let errorMessage = `Judge0 API error (${response.status}).`;

      try {
        const errorData = await response.json();
        errorMessage = errorData.error || errorData.message || errorMessage;
      } catch (error) {
        // Keep default error message
      }

      throw new Error(errorMessage);
    }

    const data = await response.json();

    if (!data.token) {
      throw new Error("Judge0 did not return a submission token.");
    }

    return data.token;
  }

  // =========================================
  // 7. CHECK SUBMISSION RESULT
  // =========================================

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

    const url =
      `${CONFIG.API_URL}/submissions/${token}` +
      `?base64_encoded=false&fields=${fields}`;

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(
        `Unable to retrieve execution result (${response.status}).`,
      );
    }

    return await response.json();
  }

  // =========================================
  // 8. POLL FOR EXECUTION RESULT
  // =========================================

  async function waitForResult(token) {
    for (let attempt = 0; attempt < CONFIG.MAX_POLL_ATTEMPTS; attempt++) {
      await new Promise((resolve) => setTimeout(resolve, CONFIG.POLL_INTERVAL));

      const result = await getSubmissionResult(token);
      const statusId = result.status?.id;

      // 1 = In Queue
      // 2 = Processing
      if (statusId === 1 || statusId === 2) {
        continue;
      }

      return result;
    }

    throw new Error("Execution is taking too long. Please try again.");
  }

  // =========================================
  // 9. FORMAT EXECUTION RESULT
  // =========================================

  function formatResult(result) {
    const status = result.status?.description || "Unknown";

    const output = result.stdout || "";
    const error = result.stderr || "";
    const compileError = result.compile_output || "";
    const message = result.message || "";

    let formattedOutput = "";

    if (output.trim()) {
      formattedOutput += output;
    }

    if (compileError.trim()) {
      formattedOutput +=
        (formattedOutput ? "\n\n" : "") + "COMPILATION ERROR:\n" + compileError;
    }

    if (error.trim()) {
      formattedOutput +=
        (formattedOutput ? "\n\n" : "") + "RUNTIME ERROR:\n" + error;
    }

    if (!formattedOutput && message) {
      formattedOutput = message;
    }

    if (!formattedOutput) {
      formattedOutput = status;
    }

    formattedOutput += `\n\nExecution Status: ${status}`;

    if (result.time !== null && result.time !== undefined) {
      formattedOutput += `\nExecution Time: ${result.time} seconds`;
    }

    if (result.memory !== null && result.memory !== undefined) {
      formattedOutput += `\nMemory Used: ${result.memory} KB`;
    }

    return formattedOutput;
  }

  // =========================================
  // 10. EXECUTE CODE
  // =========================================

  async function executeCode(data, isSubmission = false) {
    const runButton = getRunButton();
    const submitButton = getSubmitButton();

    // Prevent simultaneous executions
    if (isExecuting) {
      return null;
    }

    if (!data || !data.exercise) {
      displayOutput("Unable to identify the current exercise.", "error");
      return null;
    }

    const activeButton = isSubmission ? submitButton : runButton;

    const inactiveButton = isSubmission ? runButton : submitButton;

    const originalText = isSubmission
      ? '<i class="bi bi-check-circle me-1"></i> Submit Answer'
      : '<i class="bi bi-play-fill me-1"></i> Run Code';

    const languageId = getLanguageId(data.exercise.language);

    // Check supported language
    if (!languageId) {
      displayOutput(
        "This language is not currently supported by Judge0.\n\n" +
          "Supported languages: Java, C, and JavaScript.\n" +
          "HTML/CSS preview will be implemented separately.",
        "error",
      );

      return null;
    }

    // Check source code
    if (!data.sourceCode || !data.sourceCode.trim()) {
      displayOutput(
        "Please write some code before running your program.",
        "error",
      );

      return null;
    }

    // Lock execution
    isExecuting = true;

    try {
      // Disable both buttons
      if (inactiveButton) {
        inactiveButton.disabled = true;
      }

      setButtonLoading(activeButton, true, originalText);

      displayOutput(
        "Submitting your code to Judge0...\nPlease wait.",
        "normal",
      );

      // Create submission
      const testInput =
        testCase.input !== undefined && testCase.input !== null
          ? String(testCase.input)
          : testCase.stdin !== undefined && testCase.stdin !== null
            ? String(testCase.stdin)
            : "";

      const token = await createSubmission(
        data.sourceCode,
        languageId,
        testInput,
      );

      displayOutput(
        "Your code has been submitted.\n" + "Waiting for execution results...",
        "normal",
      );

      // Retrieve result
      const result = await waitForResult(token);

      displayOutput(
        formatResult(result),
        result.status?.id === 3 ? "success" : "error",
      );

      return result;
    } catch (error) {
      console.error("Codify Code Runner:", error);

      displayOutput(
        "EXECUTION ERROR\n\n" +
          error.message +
          "\n\nPlease check your internet connection or try again later.",
        "error",
      );

      return null;
    } finally {
      // Restore button states
      setButtonLoading(activeButton, false, originalText);

      if (inactiveButton) {
        inactiveButton.disabled = false;
      }

      // Release execution lock
      isExecuting = false;
    }
  }

  // =========================================
  // 11. NORMALIZE OUTPUT FOR COMPARISON
  // =========================================

  function normalizeOutput(value) {
    return String(value || "")
      .replace(/\r\n/g, "\n")
      .trim();
  }

  // =========================================
  // 12. SAVE SUBMISSION
  // =========================================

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
      submissionId:
        "SUB-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8),

      language: exercise.language,

      submittedAt: new Date().toISOString(),

      executionStatus: result.status?.description || "Unknown",

      executionTime: result.time || null,

      memoryUsed: result.memory || null,
    };

    const record = CodifyStorage.recordSubmission(
      currentCodifyUser.userId,
      exercise,
      submission,
      isCorrect,
    );

    if (!record || !record.success) {
      console.error("Unable to update student progress.");
      return null;
    }

    // Refresh dashboard statistics
    if (typeof initializeDashboardStatistics === "function") {
      initializeDashboardStatistics();
    }

    if (typeof initializeProgressOverview === "function") {
      initializeProgressOverview();
    }

    if (typeof initializeRecentActivity === "function") {
      initializeRecentActivity();
    }

    if (typeof initializeAchievements === "function") {
      initializeAchievements();
    }

    return record;
  }

  // =========================================
  // 13. SUBMIT EXERCISE ANSWER
  // =========================================

  async function submitExercise(data) {
    const result = await executeCode(data, true);

    if (!result) return;

    // Judge0 status 3 = Accepted / Successful
    if (result.status?.id !== 3) {
      displayOutput(
        formatResult(result) +
          "\n\nYour solution could not be evaluated because " +
          "the program did not execute successfully.",
        "error",
      );

      return;
    }

    const expectedOutput = data.exercise.expectedOutput;

    // Check expected output
    if (
      expectedOutput === undefined ||
      expectedOutput === null ||
      expectedOutput === ""
    ) {
      displayOutput(
        formatResult(result) +
          "\n\nYour program executed successfully, but this exercise " +
          "does not have an expected output configured yet.",
        "normal",
      );

      return;
    }

    const actualOutput = normalizeOutput(result.stdout);

    const correctOutput = normalizeOutput(expectedOutput);

    const isCorrect = actualOutput === correctOutput;

    // Save submission and progress
    const record = saveSubmission(data.exercise, result, isCorrect);

    if (isCorrect) {
      let successMessage =
        formatResult(result) +
        "\n\nCORRECT ANSWER!\n" +
        "Your solution passed the expected-output check.";

      if (record) {
        if (record.completedNow) {
          successMessage += `\n\nYou earned ${record.pointsEarned} points!`;
        } else if (record.alreadyCompleted) {
          successMessage +=
            "\n\nYou have already completed this exercise. " +
            "No additional points were awarded.";
        }
      }

      displayOutput(successMessage, "success");
    } else {
      displayOutput(
        formatResult(result) +
          "\n\nINCORRECT ANSWER\n" +
          "Your output does not match the expected output.\n\n" +
          "Expected:\n" +
          correctOutput,
        "error",
      );
    }
  }

  // =========================================
  // 13.5. PROGRAMMING CHALLENGES EXECUTION
  // =========================================

  function displayChallengeOutput(message, type = "normal") {
    const output = document.getElementById("challengeOutput");

    if (!output) {
      console.error("Challenge output element #challengeOutput was not found.");
      return;
    }

    output.className = "exercise-output";

    if (type === "error") {
      output.classList.add("error");
    }

    if (type === "success") {
      output.classList.add("success");
    }

    output.textContent = message;
  }

  // Generate the completion period for daily and weekly challenges
  function getChallengePeriodForRunner(challenge) {
    const now = new Date();

    if (challenge.type === "daily") {
      return [
        now.getFullYear(),
        String(now.getMonth() + 1).padStart(2, "0"),
        String(now.getDate()).padStart(2, "0"),
      ].join("-");
    }

    if (challenge.type === "weekly") {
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

  // Run challenge code using the existing Judge0 connection
  async function executeChallenge(data) {
    if (isExecuting) return null;

    if (!data || !data.challenge) {
      displayChallengeOutput(
        "Unable to identify the current programming challenge.",
        "error",
      );
      return null;
    }

    const challenge = data.challenge;
    const languageId = getLanguageId(challenge.language);

    if (!languageId) {
      displayChallengeOutput(
        "Unsupported language. Supported languages: Java, C, and JavaScript.",
        "error",
      );
      return null;
    }

    if (!data.sourceCode || !data.sourceCode.trim()) {
      displayChallengeOutput("Please write some code first.", "error");
      return null;
    }

    isExecuting = true;

    try {
      displayChallengeOutput(
        "Submitting your challenge code to Judge0...\nPlease wait.",
      );

      const token = await createSubmission(
        data.sourceCode,
        languageId,
        data.stdin,
      );

      const result = await waitForResult(token);

      displayChallengeOutput(
        formatResult(result),
        result.status?.id === 3 ? "success" : "error",
      );

      return result;
    } catch (error) {
      console.error("Codify Challenge Runner:", error);

      displayChallengeOutput(
        "CHALLENGE EXECUTION ERROR\n\n" + error.message,
        "error",
      );

      return null;
    } finally {
      isExecuting = false;
    }
  }

  // Submit challenge code against every configured test case

  async function submitChallenge(data) {
    if (isExecuting) return null;

    if (!data || !data.challenge) {
      displayChallengeOutput(
        "Unable to identify the current challenge.",
        "error",
      );
      return null;
    }

    const challenge = data.challenge;
    const testCases = Array.isArray(challenge.testCases)
      ? challenge.testCases
      : [];

    const languageId = getLanguageId(challenge.language);

    if (!languageId) {
      displayChallengeOutput("Unsupported programming language.", "error");
      return null;
    }

    if (!data.sourceCode || !data.sourceCode.trim()) {
      displayChallengeOutput("Please write your solution first.", "error");
      return null;
    }

    if (!testCases.length) {
      displayChallengeOutput("No test cases are configured.", "error");
      return null;
    }

    if (
      typeof CodifyStorage === "undefined" ||
      typeof CodifyStorage.recordChallengeCompletion !== "function"
    ) {
      displayChallengeOutput("Challenge storage is unavailable.", "error");
      return null;
    }

    if (
      typeof currentCodifyUser === "undefined" ||
      !currentCodifyUser ||
      !currentCodifyUser.userId
    ) {
      displayChallengeOutput("Please log in again.", "error");
      return null;
    }

    isExecuting = true;

    try {
      let passedCount = 0;
      const feedback = [];

      displayChallengeOutput("Running programming challenge...");

      for (let index = 0; index < testCases.length; index++) {
        const testCase = testCases[index];

        const testInput =
          testCase.input !== undefined && testCase.input !== null
            ? String(testCase.input)
            : testCase.stdin !== undefined && testCase.stdin !== null
              ? String(testCase.stdin)
              : "";

        const expectedOutput =
          testCase.expectedOutput !== undefined
            ? testCase.expectedOutput
            : testCase.expected !== undefined
              ? testCase.expected
              : testCase.output;

        if (expectedOutput === undefined || expectedOutput === null) {
          feedback.push(`Test Case ${index + 1}: Invalid expected output.`);
          continue;
        }

        const token = await createSubmission(
          data.sourceCode,
          languageId,
          testInput,
        );

        const result = await waitForResult(token);

        const actualOutput = normalizeOutput(result.stdout);
        const correctOutput = normalizeOutput(expectedOutput);

        const passed =
          result.status?.id === 3 && actualOutput === correctOutput;

        if (passed) {
          passedCount++;
          feedback.push(`Test Case ${index + 1}: PASSED`);
        } else {
          feedback.push(`Test Case ${index + 1}: FAILED`);

          if (!testCase.hidden) {
            feedback.push(`Expected: ${correctOutput}`);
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
          `Checking test cases...\n\n${feedback.join("\n")}\n\n` +
            `Progress: ${index + 1}/${testCases.length}`,
        );
      }

      if (passedCount !== testCases.length) {
        displayChallengeOutput(
          `CHALLENGE NOT COMPLETED\n\n` +
            `${passedCount}/${testCases.length} test cases passed.\n\n` +
            feedback.join("\n"),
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
          "All test cases passed, but completion could not be saved.\n" +
            (record?.message || ""),
          "error",
        );
        return record;
      }

      let message = "CHALLENGE COMPLETED!\n\n";
      message += `All ${testCases.length} test cases passed.\n\n`;

      if (record.alreadyCompleted) {
        message += "Already completed. No additional points awarded.";
      } else {
        message += `You earned ${record.pointsEarned} points!\n`;
        message += `Total Points: ${record.totalPoints}`;
      }

      displayChallengeOutput(message, "success");

      if (typeof initializeDashboardStatistics === "function") {
        initializeDashboardStatistics();
      }

      if (typeof initializeProgressOverview === "function") {
        initializeProgressOverview();
      }

      if (typeof initializeRecentActivity === "function") {
        initializeRecentActivity();
      }

      if (typeof initializeAchievements === "function") {
        initializeAchievements();
      }

      if (typeof renderProgrammingChallenges === "function") {
        renderProgrammingChallenges();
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
      isExecuting = false;
    }
  }

  // =========================================
  // 14. EVENT LISTENERS
  // =========================================

  function initialize() {
    window.addEventListener("codify:run", async function (event) {
      await executeCode(event.detail, false);
    });

    window.addEventListener("codify:submit", async function (event) {
      await submitExercise(event.detail);
    });

    window.addEventListener("codify:run-challenge", async function (event) {
      await executeChallenge(event.detail);
    });

    window.addEventListener("codify:submit-challenge", async function (event) {
      console.log("SUBMIT CHALLENGE EVENT RECEIVED:", event.detail);
      await submitChallenge(event.detail);
    });
    console.log("Codify Judge0 Code Runner initialized.");
  }

  return {
    initialize,
  };
})();

CodifyCodeRunner.initialize();
