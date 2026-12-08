/*
==========================================================
 CODIFY - APPLICATION CONTROLLER
 File: app.js

 FEATURES:
 1. Authentication and session validation
 2. User information display
 3. Student and administrator access
 4. Logout functionality
 5. Dark and light theme switching
 6. Responsive sidebar navigation
 7. Exercise library and difficulty filters
 8. Programming language filters
 9. Exercise details modal
 10. Dashboard statistics and progress
 11. Recent activity and achievements
==========================================================
*/

// ==========================================================
// 1. APPLICATION INITIALIZATION
// ==========================================================

document.addEventListener("DOMContentLoaded", initializeApp);

let currentCodifyUser = null;
let activeDifficultyFilter = "all";
let activeLanguageFilter = "all";

// ==========================================================
// MONACO EDITOR CONFIGURATION
// ==========================================================

let codifyMonacoEditor = null;
let codifyMonacoLoadPromise = null;

const MONACO_CDN_BASE =
  "https://cdn.jsdelivr.net/npm/monaco-editor@0.58.0/min/";

// Load Monaco Editor
function loadMonacoEditor() {
  if (window.monaco) {
    return Promise.resolve(window.monaco);
  }

  if (codifyMonacoLoadPromise) {
    return codifyMonacoLoadPromise;
  }

  if (typeof window.require !== "function") {
    return Promise.reject(new Error("Monaco Editor loader was not found."));
  }

  window.require.config({
    paths: {
      vs: MONACO_CDN_BASE + "vs",
    },
  });

  // Configure Monaco workers for CDN loading.
  window.MonacoEnvironment = {
    getWorkerUrl: function () {
      const workerCode = `
                self.MonacoEnvironment = {
                    baseUrl: '${MONACO_CDN_BASE}'
                };

                importScripts(
                    '${MONACO_CDN_BASE}vs/base/worker/workerMain.js'
                );
            `;

      return (
        "data:text/javascript;charset=utf-8," + encodeURIComponent(workerCode)
      );
    },
  };

  codifyMonacoLoadPromise = new Promise((resolve, reject) => {
    window.require(
      ["vs/editor/editor.main"],

      function () {
        resolve(window.monaco);
      },

      function (error) {
        reject(error);
      },
    );
  });

  return codifyMonacoLoadPromise;
}

// Convert Codify language IDs to Monaco language IDs.
function getMonacoLanguage(language) {
  const languageMap = {
    java: "java",
    javascript: "javascript",
    c: "c",
    html: "html",
  };

  return languageMap[language] || "plaintext";
}

function initializeApp() {
  console.log("Initializing Codify Dashboard...");

  const session = CodifyStorage.getSession();

  if (!session) {
    redirectToLogin();
    return;
  }

  const user = CodifyStorage.getUsers().find(
    (account) => account.userId === session.userId,
  );

  if (!user || user.status !== "active") {
    CodifyStorage.clearSession();
    redirectToLogin();
    return;
  }

  currentCodifyUser = user;

  displayUserInformation(user);
  initializeRoleAccess(user);
  initializeLogout();
  initializeAppTheme();
  initializeSidebar();
  initializeNavigation();

  initializeExerciseLibrary();
  initializeExerciseFilters();
  initializeLanguageFilters();
  initializeExerciseDetails();

  initializeDashboardStatistics();
  initializeProgressOverview();
  initializeRecentActivity();
  initializeAchievements();
  initializeAdminStatistics();
  initializeExerciseManagement();

  console.log("Codify Dashboard Ready!");
}

// ==========================================================
// 2. REDIRECT TO LOGIN
// ==========================================================

function redirectToLogin() {
  window.location.replace("index.html");
}

// ==========================================================
// 3. USER INFORMATION
// ==========================================================

function displayUserInformation(user) {
  document.querySelectorAll("[data-user-name]").forEach((element) => {
    element.textContent = user.fullName || user.username || "Student";
  });

  document.querySelectorAll("[data-user-email]").forEach((element) => {
    element.textContent = user.email || "";
  });

  document.querySelectorAll("[data-user-role]").forEach((element) => {
    element.textContent = user.role === "admin" ? "Administrator" : "Student";
  });

  const fullName = user.fullName || user.username || "User";

  const initials = fullName
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((name) => name.charAt(0).toUpperCase())
    .join("");

  document.querySelectorAll("[data-user-initials]").forEach((element) => {
    element.textContent = initials || "U";
  });

  const greeting = document.getElementById("welcomeName");

  if (greeting) {
    greeting.textContent = fullName;
  }
}

// ==========================================================
// 4. ROLE-BASED ACCESS
// ==========================================================

function initializeRoleAccess(user) {
  document.querySelectorAll('[data-role="student"]').forEach((element) => {
    element.hidden = user.role !== "student";
  });

  document.querySelectorAll('[data-role="admin"]').forEach((element) => {
    element.hidden = user.role !== "admin";
  });

  console.log("Logged-in role:", user.role);
}

// ==========================================================
// 5. LOGOUT
// ==========================================================

function initializeLogout() {
  document.querySelectorAll("[data-logout]").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.preventDefault();

      if (!confirm("Are you sure you want to log out?")) {
        return;
      }

      CodifyStorage.clearSession();
      window.location.replace("index.html");
    });
  });
}

// ==========================================================
// 6. THEME SWITCHING
// ==========================================================

function initializeAppTheme() {
  const themeButton = document.getElementById("themeToggle");

  const savedTheme = localStorage.getItem("codify-theme") || "dark";

  applyAppTheme(savedTheme);

  if (!themeButton) {
    return;
  }

  updateAppThemeIcon(themeButton);

  themeButton.addEventListener("click", () => {
    const currentTheme = document.documentElement.getAttribute("data-theme");

    const newTheme = currentTheme === "dark" ? "light" : "dark";

    applyAppTheme(newTheme);
    updateAppThemeIcon(themeButton);
  });
}

function applyAppTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  document.body.setAttribute("data-theme", theme);

  localStorage.setItem("codify-theme", theme);

  // Update Monaco Editor theme
  if (window.monaco && codifyMonacoEditor) {
    monaco.editor.setTheme(theme === "dark" ? "vs-dark" : "vs");
  }

  // Update theme toggle icon
  const themeButton = document.getElementById("themeToggle");

  if (themeButton) {
    updateAppThemeIcon(themeButton);
  }
}

function updateAppThemeIcon(button) {
  const currentTheme = document.documentElement.getAttribute("data-theme");

  if (currentTheme === "dark") {
    button.innerHTML = '<i class="bi bi-sun"></i>';
    button.title = "Switch to Light Mode";
  } else {
    button.innerHTML = '<i class="bi bi-moon-stars"></i>';
    button.title = "Switch to Dark Mode";
  }
}

// ==========================================================
// 7. RESPONSIVE SIDEBAR
// ==========================================================

function initializeSidebar() {
  const sidebar = document.getElementById("sidebar");
  const menuToggle = document.getElementById("menuToggle");
  const sidebarClose = document.getElementById("sidebarClose");
  const overlay = document.getElementById("sidebarOverlay");

  if (!sidebar) {
    return;
  }

  function openSidebar() {
    sidebar.classList.add("active");

    if (overlay) {
      overlay.classList.add("active");
    }
  }

  function closeSidebar() {
    sidebar.classList.remove("active");

    if (overlay) {
      overlay.classList.remove("active");
    }
  }

  if (menuToggle) {
    menuToggle.addEventListener("click", openSidebar);
  }

  if (sidebarClose) {
    sidebarClose.addEventListener("click", closeSidebar);
  }

  if (overlay) {
    overlay.addEventListener("click", closeSidebar);
  }

  sidebar.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", closeSidebar);
  });
}

// ==========================================================
// 8. SIDEBAR NAVIGATION
// ==========================================================

function initializeNavigation() {
  const navigationLinks = document.querySelectorAll(
    ".sidebar-navigation .sidebar-link",
  );

  navigationLinks.forEach((link) => {
    link.addEventListener("click", () => {
      navigationLinks.forEach((navLink) => {
        navLink.classList.remove("active");
      });

      link.classList.add("active");
    });
  });
}

// ==========================================================
// 9. DEFAULT EXERCISE LIBRARY
// ==========================================================

function getDefaultExercises() {
  return [
    // --------------------------------------------------
    // JAVA
    // --------------------------------------------------

    {
      id: "java-001",
      title: "Hello, World!",
      language: "java",
      difficulty: "beginner",
      points: 10,
      description: "Write your first Java program.",
      instructions: [
        "Create a Java class named Main.",
        "Inside the main method, print Hello, World! to the console.",
        "Make sure the output matches the required text.",
      ],
      starterCode: `public class Main {
    public static void main(String[] args) {

        // Write your code here

    }
}`,
      expectedOutput: "Hello, World!",
    },

    {
      id: "java-002",
      title: "Simple Calculator",
      language: "java",
      difficulty: "beginner",
      points: 15,
      description: "Practice variables and arithmetic operations.",
      instructions: [
        "Declare two integer variables.",
        "Add the two numbers.",
        "Display the result using System.out.println().",
      ],
      starterCode: `public class Main {
    public static void main(String[] args) {

        int number1 = 10;
        int number2 = 5;

        // Calculate and display the sum

    }
}`,
      expectedOutput: "15",
    },

    {
      id: "java-003",
      title: "Student Grade Calculator",
      language: "java",
      difficulty: "intermediate",
      points: 25,
      description: "Use conditional statements to determine a student's grade.",
      instructions: [
        "Create a variable containing a student's numerical grade.",
        "Use if-else statements to determine the result.",
        "Display Passed if the grade is at least 75; otherwise display Failed.",
      ],
      starterCode: `public class Main {
    public static void main(String[] args) {

        int grade = 85;

        // Write your conditional statements here

    }
}`,
      expectedOutput: "Passed",
    },

    // --------------------------------------------------
    // JAVASCRIPT
    // --------------------------------------------------

    {
      id: "js-001",
      title: "Hello, JavaScript!",
      language: "javascript",
      difficulty: "beginner",
      points: 10,
      description: "Display your first message using JavaScript.",
      instructions: [
        "Use console.log().",
        "Display the message Hello, JavaScript!.",
      ],
      starterCode: `// Write your first JavaScript statement

`,
      expectedOutput: "Hello, JavaScript!",
    },

    {
      id: "js-002",
      title: "Calculate Two Numbers",
      language: "javascript",
      difficulty: "beginner",
      points: 15,
      description: "Practice variables and basic arithmetic.",
      instructions: [
        "Create two variables containing numbers.",
        "Add the two values.",
        "Display the result using console.log().",
      ],
      starterCode: `let number1 = 20;
let number2 = 10;

// Calculate and display the sum

`,
      expectedOutput: "30",
    },

    {
      id: "js-003",
      title: "Even or Odd",
      language: "javascript",
      difficulty: "intermediate",
      points: 25,
      description: "Use conditional statements and the modulo operator.",
      instructions: [
        "Create a variable containing an integer.",
        "Use the modulo operator (%) to check whether it is divisible by 2.",
        "Display Even or Odd.",
      ],
      starterCode: `let number = 7;

// Check whether the number is even or odd

`,
      expectedOutput: "Odd",
    },

    // --------------------------------------------------
    // C PROGRAMMING
    // --------------------------------------------------

    {
      id: "c-001",
      title: "Hello, World!",
      language: "c",
      difficulty: "beginner",
      points: 10,
      description: "Create your first program using the C language.",
      instructions: [
        "Include the stdio.h header file.",
        "Create the main() function.",
        "Display Hello, World! using printf().",
      ],
      starterCode: `#include <stdio.h>

int main() {

    // Write your code here

    return 0;
}`,
      expectedOutput: "Hello, World!",
    },

    {
      id: "c-002",
      title: "Add Two Integers",
      language: "c",
      difficulty: "beginner",
      points: 15,
      description: "Practice variables and arithmetic in C.",
      instructions: [
        "Declare two integer variables.",
        "Add the values.",
        "Display the result using printf().",
      ],
      starterCode: `#include <stdio.h>

int main() {

    int number1 = 10;
    int number2 = 5;

    // Calculate and display the sum

    return 0;
}`,
      expectedOutput: "15",
    },

    {
      id: "c-003",
      title: "Number Classification",
      language: "c",
      difficulty: "intermediate",
      points: 25,
      description: "Use if-else statements to classify a number.",
      instructions: [
        "Declare an integer variable.",
        "Check whether it is positive, negative, or zero.",
        "Display the appropriate result.",
      ],
      starterCode: `#include <stdio.h>

int main() {

    int number = -5;

    // Write your conditional statements here

    return 0;
}`,
      expectedOutput: "Negative",
    },

    // --------------------------------------------------
    // HTML AND CSS
    // --------------------------------------------------

    {
      id: "html-001",
      title: "Your First Webpage",
      language: "html",
      difficulty: "beginner",
      points: 10,
      description: "Build a simple webpage using HTML.",
      instructions: [
        "Create a valid HTML document.",
        "Add a heading containing Welcome to Codify.",
        "Add a paragraph containing I am learning HTML.",
      ],
      starterCode: `<!DOCTYPE html>
<html lang="en">
<head>
    <title>My First Webpage</title>
</head>
<body>

    <!-- Write your HTML here -->

</body>
</html>`,
      expectedOutput: "Welcome to Codify",
    },

    {
      id: "html-002",
      title: "Style a Heading",
      language: "html",
      difficulty: "beginner",
      points: 15,
      description: "Use CSS to customize the appearance of a webpage.",
      instructions: [
        "Create an h1 heading.",
        "Use CSS to change its text color to blue.",
        "Set its font size to 32px.",
      ],
      starterCode: `<!DOCTYPE html>
<html lang="en">
<head>
    <style>
        /* Write your CSS here */

    </style>
</head>
<body>

    <h1>Welcome to Codify</h1>

</body>
</html>`,
      expectedOutput: "Blue heading",
    },

    {
      id: "html-003",
      title: "Create a Profile Card",
      language: "html",
      difficulty: "intermediate",
      points: 25,
      description: "Combine HTML and CSS to create a simple profile card.",
      instructions: [
        "Create a container for a profile card.",
        "Add a name and a short description.",
        "Use CSS to add padding, a background color, and rounded corners.",
      ],
      starterCode: `<!DOCTYPE html>
<html lang="en">
<head>
    <style>
        /* Add your profile card styles */

    </style>
</head>
<body>

    <!-- Create your profile card here -->

</body>
</html>`,
      expectedOutput: "Profile card",
    },
  ];
}

// ==========================================================
// 10. INITIALIZE EXERCISE LIBRARY
// ==========================================================

function initializeExerciseLibrary() {
  let exercises = CodifyStorage.getExercises();

  // Seed the library on the first visit.
  if (exercises.length === 0) {
    exercises = getDefaultExercises();
    CodifyStorage.saveExercises(exercises);
  }

  updateLanguageExerciseCounts();
  renderExercises();
}

// ==========================================================
// 11. RENDER EXERCISES
// ==========================================================

function renderExercises() {
  const exerciseList = document.getElementById("exerciseList");

  if (!exerciseList) {
    return;
  }

  const exercises = CodifyStorage.getExercises();

  const filteredExercises = exercises.filter((exercise) => {
    const matchesDifficulty =
      activeDifficultyFilter === "all" ||
      exercise.difficulty === activeDifficultyFilter;

    const matchesLanguage =
      activeLanguageFilter === "all" ||
      exercise.language === activeLanguageFilter;

    return matchesDifficulty && matchesLanguage;
  });

  if (filteredExercises.length === 0) {
    exerciseList.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">
                    <i class="bi bi-search"></i>
                </div>
                <h3>No exercises found</h3>
                <p>Try selecting another difficulty or programming language.</p>
            </div>
        `;
    return;
  }

  exerciseList.innerHTML = filteredExercises
    .map((exercise) => {
      const languageName = getLanguageName(exercise.language);

      const isCompleted = isExerciseCompleted(exercise.id);

      return `
            <article class="exercise-card">

                <div class="exercise-card-header">
                    <span class="exercise-language">
                        ${escapeHTML(languageName)}
                    </span>

                    <span class="exercise-difficulty difficulty-${escapeHTML(exercise.difficulty)}">
                        ${capitalize(exercise.difficulty)}
                    </span>
                </div>

                <div class="exercise-card-body">
                    <h3>${escapeHTML(exercise.title)}</h3>

                    <p>${escapeHTML(exercise.description)}</p>
                </div>

                <div class="exercise-card-footer">

                    <span class="exercise-points">
                        <i class="bi bi-lightning-charge"></i>
                        ${Number(exercise.points) || 0} Points
                    </span>

                    <button
                        type="button"
                        class="btn-primary-custom exercise-start-button"
                        data-view-exercise="${escapeHTML(exercise.id)}"
                    >
                        ${isCompleted ? "Review Exercise" : "Start Exercise"}
                        <i class="bi bi-arrow-right"></i>
                    </button>

                </div>

            </article>
        `;
    })
    .join("");
}

// ==========================================================
// 12. DIFFICULTY FILTERS
// ==========================================================

function initializeExerciseFilters() {
  const filterButtons = document.querySelectorAll("[data-filter]");

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      activeDifficultyFilter = button.dataset.filter;

      filterButtons.forEach((filterButton) => {
        filterButton.classList.remove("active");
      });

      button.classList.add("active");

      renderExercises();
    });
  });
}

// ==========================================================
// 13. PROGRAMMING LANGUAGE FILTERS
// ==========================================================

function initializeLanguageFilters() {
  document.querySelectorAll("[data-language]").forEach((link) => {
    link.addEventListener("click", () => {
      const selectedLanguage = link.dataset.language;

      activeLanguageFilter = selectedLanguage;

      activeDifficultyFilter = "all";

      document.querySelectorAll("[data-filter]").forEach((button) => {
        button.classList.toggle("active", button.dataset.filter === "all");
      });

      renderExercises();

      document.getElementById("exercises")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });
  });

  // View All Exercises links.
  document.querySelectorAll('a[href="#all-exercises"]').forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();

      activeLanguageFilter = "all";
      activeDifficultyFilter = "all";

      document.querySelectorAll("[data-filter]").forEach((button) => {
        button.classList.toggle("active", button.dataset.filter === "all");
      });

      renderExercises();

      document.getElementById("exercises")?.scrollIntoView({
        behavior: "smooth",
      });
    });
  });
}

// ==========================================================
// 14. LANGUAGE EXERCISE COUNTS
// ==========================================================

function updateLanguageExerciseCounts() {
  const exercises = CodifyStorage.getExercises();

  document.querySelectorAll("[data-language-count]").forEach((element) => {
    const language = element.dataset.languageCount;

    const count = exercises.filter(
      (exercise) => exercise.language === language,
    ).length;

    element.textContent = count;
  });
}

// ==========================================================
// 15. EXERCISE DETAILS MODAL
// ==========================================================

function initializeExerciseDetails() {
  const exerciseList = document.getElementById("exerciseList");

  if (!exerciseList) {
    return;
  }

  exerciseList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-view-exercise]");

    if (!button) {
      return;
    }

    const exerciseId = button.dataset.viewExercise;

    const exercise = CodifyStorage.getExerciseById(exerciseId);

    if (exercise) {
      openExerciseDetails(exercise);
    }
  });
}

// ==========================================================
// EXERCISE DETAILS + MONACO CODE EDITOR
// ==========================================================

function openExerciseDetails(exercise) {
  let modalElement = document.getElementById("exerciseDetailsModal");

  // Create the exercise modal if it does not exist
  if (!modalElement) {
    modalElement = document.createElement("div");
    modalElement.id = "exerciseDetailsModal";
    modalElement.className = "modal fade";
    modalElement.tabIndex = -1;

    document.body.appendChild(modalElement);
  }

  // Dispose of the previous Monaco instance
  if (codifyMonacoEditor) {
    codifyMonacoEditor.dispose();
    codifyMonacoEditor = null;
  }

  const languageName = getLanguageName(exercise.language);

  modalElement.innerHTML = `
        <div class="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable">
            <div class="modal-content">

                <div class="modal-header">
                    <div>
                        <h5 class="modal-title fw-bold">
                            ${escapeHTML(exercise.title)}
                        </h5>

                        <small class="text-muted">
                            ${escapeHTML(languageName)}
                            &bull;
                            ${escapeHTML(capitalize(exercise.difficulty))}
                            &bull;
                            ${Number(exercise.points) || 0} points
                        </small>
                    </div>

                    <button type="button"
                        class="btn-close"
                        data-bs-dismiss="modal">
                    </button>
                </div>

                <div class="modal-body">

                    <!-- Exercise Instructions -->
                    <section class="exercise-instructions mb-4">
                        <h6 class="fw-bold">Problem Description</h6>

                        <p class="text-muted">
                            ${escapeHTML(exercise.description || "")}
                        </p>

                        <h6 class="fw-bold mt-3">Instructions</h6>

                        <ol>
                            ${(exercise.instructions || [])
                              .map((item) => `<li>${escapeHTML(item)}</li>`)
                              .join("")}
                        </ol>
                    </section>

                    <hr>

                    <!-- Code Editor -->
                    <div class="d-flex justify-content-between
                        align-items-center mb-2">

                        <h6 class="fw-bold mb-0">
                            <i class="bi bi-code-slash me-2"></i>
                            Code Editor
                        </h6>

                        <button id="resetExerciseCode"
                            class="btn btn-sm btn-outline-secondary">
                            <i class="bi bi-arrow-counterclockwise me-1"></i>
                            Reset Code
                        </button>
                    </div>

                    <div id="monacoEditorContainer"
                        class="monaco-editor-container">
                    </div>

                    <!-- Standard Input -->
                    <div class="mt-4">
                        <label for="exerciseInput"
                            class="form-label fw-bold">
                            <i class="bi bi-input-cursor-text me-2"></i>
                            Custom Input (stdin)
                        </label>

                        <textarea
                            id="exerciseInput"
                            class="form-control"
                            rows="3"
                            placeholder="Enter program input here, if needed..."></textarea>
                    </div>

                    <!-- Output Console -->
                    <div class="mt-4">

                        <div class="d-flex justify-content-between
                            align-items-center mb-2">

                            <h6 class="fw-bold mb-0">
                                <i class="bi bi-terminal me-2"></i>
                                Output Console
                            </h6>

                            <button id="clearExerciseOutput"
                                class="btn btn-sm btn-outline-secondary">
                                <i class="bi bi-trash me-1"></i>
                                Clear
                            </button>
                        </div>

                        <div id="exerciseOutput"
                            class="exercise-output"
                            role="status"
                            aria-live="polite">
                            <span class="text-muted">
                                Your program output will appear here...
                            </span>
                        </div>

                    </div>

                </div>

                <!-- Modal Footer -->
                <div class="modal-footer">

                    <button type="button"
                        class="btn btn-outline-secondary"
                        data-bs-dismiss="modal">
                        Close
                    </button>

                    <button id="runExerciseCode"
                        type="button"
                        class="btn btn-primary"
                        disabled>
                        <i class="bi bi-play-fill me-1"></i>
                        Run Code
                    </button>

                    <button id="submitExerciseCode"
                        type="button"
                        class="btn btn-success"
                        disabled>
                        <i class="bi bi-check-circle me-1"></i>
                        Submit Answer
                    </button>

                </div>

            </div>
        </div>
    `;

  const modal = bootstrap.Modal.getOrCreateInstance(modalElement);

  const runButton = document.getElementById("runExerciseCode");
  const submitButton = document.getElementById("submitExerciseCode");
  const outputConsole = document.getElementById("exerciseOutput");
  const inputField = document.getElementById("exerciseInput");

  // Initialize Monaco after the modal becomes visible
  modalElement.addEventListener(
    "shown.bs.modal",
    async function initializeEditor() {
      try {
        const monacoInstance = await loadMonacoEditor();

        codifyMonacoEditor = monacoInstance.editor.create(
          document.getElementById("monacoEditorContainer"),
          {
            value: exercise.starterCode || "",
            language: getMonacoLanguage(exercise.language),

            theme:
              document.documentElement.dataset.theme === "light"
                ? "vs"
                : "vs-dark",

            automaticLayout: true,
            fontSize: 14,
            fontFamily: "Consolas, 'Courier New', monospace",
            fontLigatures: true,
            minimap: { enabled: false },
            lineNumbers: "on",
            roundedSelection: false,
            scrollBeyondLastLine: false,
            wordWrap: "on",
            tabSize: 4,
            insertSpaces: true,
            renderLineHighlight: "all",
            padding: { top: 15, bottom: 15 },
            cursorSmoothCaretAnimation: "on",
            suggestOnTriggerCharacters: true,
          },
        );

        runButton.disabled = false;
        submitButton.disabled = false;
      } catch (error) {
        console.error("Monaco initialization error:", error);

        outputConsole.textContent =
          "Unable to load the code editor. Please check your internet connection and refresh the page.";
      }
    },
    { once: true },
  );

  // Run Code
  runButton.addEventListener("click", function () {
    if (!codifyMonacoEditor) return;

    window.dispatchEvent(
      new CustomEvent("codify:run", {
        detail: {
          exercise: exercise,
          sourceCode: codifyMonacoEditor.getValue(),
          stdin: inputField.value,
        },
      }),
    );
  });

  // Submit Answer
  submitButton.addEventListener("click", function () {
    if (!codifyMonacoEditor) return;

    window.dispatchEvent(
      new CustomEvent("codify:submit", {
        detail: {
          exercise: exercise,
          sourceCode: codifyMonacoEditor.getValue(),
          stdin: inputField.value,
        },
      }),
    );
  });

  // Reset Code
  document
    .getElementById("resetExerciseCode")
    .addEventListener("click", function () {
      if (!codifyMonacoEditor) return;

      if (confirm("Are you sure you want to reset your code?")) {
        codifyMonacoEditor.setValue(exercise.starterCode || "");
      }
    });

  // Clear Output
  document
    .getElementById("clearExerciseOutput")
    .addEventListener("click", function () {
      outputConsole.textContent = "Your program output will appear here...";
    });

  modal.show();
}

// ==========================================================
// 16. DASHBOARD STATISTICS
// ==========================================================

function initializeDashboardStatistics() {
  if (!currentCodifyUser) return;

  const userId = currentCodifyUser.userId;

  const progress = CodifyStorage.getUserProgress(userId);
  const submissions = CodifyStorage.getUserSubmissions(userId);

  const completedExercises = Array.isArray(progress.completedExercises)
    ? progress.completedExercises
    : [];

  const totalSubmissions = submissions.length;

  const successfulSubmissions = submissions.filter((submission) =>
    isSubmissionCorrect(submission),
  ).length;

  const accuracy =
    totalSubmissions > 0
      ? Math.round((successfulSubmissions / totalSubmissions) * 100)
      : 0;

  const statistics = {
    completed: completedExercises.length,
    points: Number(progress.points) || 0,
    streak: calculateLearningStreak(submissions),
    accuracy: accuracy + "%",
  };

  Object.entries(statistics).forEach(([key, value]) => {
    const element = document.querySelector(`[data-stat="${key}"]`);

    if (element) {
      element.textContent = value;
    }
  });
}

// ==========================================================
// 17. SUBMISSION STATUS HELPER
// ==========================================================

function isSubmissionCorrect(submission) {
  if (!submission) return false;

  return (
    submission.isCorrect === true ||
    submission.status === "passed" ||
    submission.status === "completed"
  );
}

// ==========================================================
// 18. LEARNING STREAK
// ==========================================================

function calculateLearningStreak(submissions) {
  if (!Array.isArray(submissions) || submissions.length === 0) {
    return 0;
  }

  // Get unique submission dates using the user's local timezone.
  const activityDates = [
    ...new Set(
      submissions
        .map((submission) => {
          if (!submission.submittedAt) return null;

          const date = new Date(submission.submittedAt);

          if (isNaN(date.getTime())) return null;

          return getLocalDateString(date);
        })
        .filter(Boolean),
    ),
  ]
    .sort()
    .reverse();

  if (activityDates.length === 0) {
    return 0;
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const todayString = getLocalDateString(today);

  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const yesterdayString = getLocalDateString(yesterday);

  // A streak remains active if the latest activity was today
  // or yesterday.
  if (
    activityDates[0] !== todayString &&
    activityDates[0] !== yesterdayString
  ) {
    return 0;
  }

  let streak = 0;

  const expectedDate = new Date(activityDates[0] + "T00:00:00");

  for (const dateString of activityDates) {
    const currentDate = new Date(dateString + "T00:00:00");

    if (currentDate.getTime() !== expectedDate.getTime()) {
      break;
    }

    streak++;

    expectedDate.setDate(expectedDate.getDate() - 1);
  }

  return streak;
}

// ==========================================================
// 19. LOCAL DATE HELPER
// ==========================================================

function getLocalDateString(date) {
  const year = date.getFullYear();

  const month = String(date.getMonth() + 1).padStart(2, "0");

  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

// ==========================================================
// 20. PROGRESS OVERVIEW
// ==========================================================

function initializeProgressOverview() {
  if (!currentCodifyUser) return;

  const exercises = CodifyStorage.getExercises();

  const progress = CodifyStorage.getUserProgress(currentCodifyUser.userId);

  const completedExercises = Array.isArray(progress.completedExercises)
    ? progress.completedExercises
    : [];

  const totalExercises = exercises.length;

  const overallPercentage =
    totalExercises > 0
      ? Math.round((completedExercises.length / totalExercises) * 100)
      : 0;

  updateProgressElement("overall", overallPercentage);

  ["java", "javascript", "c", "html"].forEach((language) => {
    const languageExercises = exercises.filter(
      (exercise) => exercise.language === language,
    );

    const completedForLanguage = languageExercises.filter((exercise) =>
      completedExercises.includes(exercise.id),
    ).length;

    const percentage =
      languageExercises.length > 0
        ? Math.round((completedForLanguage / languageExercises.length) * 100)
        : 0;

    updateProgressElement(language, percentage);
  });
}

function updateProgressElement(key, percentage) {
  const textElement = document.querySelector(`[data-progress="${key}"]`);

  const barElement = document.querySelector(`[data-progress-bar="${key}"]`);

  if (textElement) {
    textElement.textContent = percentage + "%";
  }

  if (barElement) {
    barElement.style.width = percentage + "%";
    barElement.setAttribute("aria-valuenow", percentage);
  }
}

// ==========================================================
// 21. RECENT ACTIVITY
// ==========================================================

function initializeRecentActivity() {
  const activityList = document.getElementById("activityList");

  if (!activityList || !currentCodifyUser) return;

  const submissions = CodifyStorage.getUserSubmissions(currentCodifyUser.userId)
    .filter((submission) => submission.submittedAt)
    .sort((a, b) => {
      return new Date(b.submittedAt) - new Date(a.submittedAt);
    })
    .slice(0, 5);

  if (submissions.length === 0) {
    activityList.innerHTML = `
            <div class="empty-state activity-empty">
                <div class="empty-state-icon">
                    <i class="bi bi-clock-history"></i>
                </div>

                <h3>No recent activity</h3>

                <p>
                    Your completed exercises and submissions
                    will appear here.
                </p>
            </div>
        `;

    return;
  }

  activityList.innerHTML = submissions
    .map((submission) => {
      const exercise = CodifyStorage.getExerciseById(submission.exerciseId);

      const title =
        exercise?.title || submission.exerciseTitle || "Exercise submission";

      const passed = isSubmissionCorrect(submission);

      const submittedDate = new Date(submission.submittedAt);

      const date = isNaN(submittedDate.getTime())
        ? "Recently"
        : submittedDate.toLocaleString();

      return `
            <div class="activity-item">

                <div class="activity-icon">
                    <i class="bi ${
                      passed ? "bi-check-circle" : "bi-code-slash"
                    }"></i>
                </div>

                <div class="activity-information">
                    <strong>${escapeHTML(title)}</strong>

                    <span>${escapeHTML(date)}</span>
                </div>

                <span class="activity-status">
                    ${passed ? "Passed" : "Attempted"}
                </span>

            </div>
        `;
    })
    .join("");
}

// ==========================================================
// 22. ACHIEVEMENTS
// ==========================================================

function initializeAchievements() {
  if (!currentCodifyUser) return;

  const progress = CodifyStorage.getUserProgress(currentCodifyUser.userId);

  const completedCount = Array.isArray(progress.completedExercises)
    ? progress.completedExercises.length
    : 0;

  const submissions = CodifyStorage.getUserSubmissions(
    currentCodifyUser.userId,
  );

  const streak = calculateLearningStreak(submissions);

  const achievements = [
    {
      title: "First Steps",
      description: "Complete your first exercise.",
      icon: "bi-flag",
      unlocked: completedCount >= 1,
    },
    {
      title: "Code Enthusiast",
      description: "Complete 10 exercises.",
      icon: "bi-lightning-charge",
      unlocked: completedCount >= 10,
    },
    {
      title: "Problem Solver",
      description: "Complete 25 exercises.",
      icon: "bi-trophy",
      unlocked: completedCount >= 25,
    },
    {
      title: "Consistency Champion",
      description: "Maintain a 3-day learning streak.",
      icon: "bi-calendar-check",
      unlocked: streak >= 3,
    },
  ];

  const achievementGrid = document.querySelector(".achievement-grid");

  if (!achievementGrid) return;

  achievementGrid.innerHTML = achievements
    .map(
      (achievement) => `
        <div class="achievement-card ${achievement.unlocked ? "" : "locked"}">

            <div class="achievement-icon">
                <i class="bi ${achievement.icon}"></i>
            </div>

            <div>
                <h3>${escapeHTML(achievement.title)}</h3>

                <p>${escapeHTML(achievement.description)}</p>
            </div>

            <span class="achievement-status">
                ${achievement.unlocked ? "Unlocked" : "Locked"}
            </span>

        </div>
    `,
    )
    .join("");
}

// ==========================================================
// 21. ADMINISTRATOR STATISTICS
// ==========================================================

function initializeAdminStatistics() {
  if (!currentCodifyUser || currentCodifyUser.role !== "admin") {
    return;
  }

  const statistics = {
    users: CodifyStorage.getUsers().length,
    exercises: CodifyStorage.getExercises().length,
    submissions: CodifyStorage.getSubmissions().length,
  };

  Object.entries(statistics).forEach(([key, value]) => {
    const element = document.querySelector(`[data-admin-stat="${key}"]`);

    if (element) {
      element.textContent = value;
    }
  });
}

// ==========================================================
// 22. EXERCISE COMPLETION CHECK
// ==========================================================

function isExerciseCompleted(exerciseId) {
  if (!currentCodifyUser) {
    return false;
  }

  const progress = CodifyStorage.getUserProgress(currentCodifyUser.userId);

  return (
    Array.isArray(progress.completedExercises) &&
    progress.completedExercises.includes(exerciseId)
  );
}

// ==========================================================
// 23. HELPER FUNCTIONS
// ==========================================================

function getLanguageName(language) {
  const languages = {
    java: "Java",
    javascript: "JavaScript",
    c: "C Programming",
    html: "HTML & CSS",
  };

  return languages[language] || language;
}

function capitalize(value) {
  return (
    String(value || "")
      .charAt(0)
      .toUpperCase() + String(value || "").slice(1)
  );
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[character];
  });
}

// ==========================================================
// 24. PREVENT UNAUTHORIZED DASHBOARD ACCESS
// ==========================================================

window.addEventListener("pageshow", function () {
  const session = CodifyStorage.getSession();

  if (!session && window.location.pathname.endsWith("app.html")) {
    redirectToLogin();
  }
});

/* ==========================================================
   CODIFY - ADMIN EXERCISE MANAGEMENT
   Add, Edit, Delete, Search, and Filter Exercises
   ========================================================== */

/* ----------------------------------------------------------
   1. INITIALIZE EXERCISE MANAGEMENT
---------------------------------------------------------- */

function initializeExerciseManagement() {
  const managementSection = document.getElementById("manage-exercises");

  // Only administrators can access exercise management.
  if (!managementSection || currentCodifyUser?.role !== "admin") {
    return;
  }

  const exerciseForm = document.getElementById("manageExerciseForm");
  const addButton = document.getElementById("addExerciseButton");
  const searchInput = document.getElementById("adminExerciseSearch");
  const languageFilter = document.getElementById("adminLanguageFilter");
  const difficultyFilter = document.getElementById("adminDifficultyFilter");
  const tableBody = document.getElementById("adminExerciseTableBody");

  if (!exerciseForm || !addButton || !tableBody) {
    console.error("Codify: Exercise management elements were not found.");
    return;
  }

  // Prevent duplicate event listeners.
  if (managementSection.dataset.initialized === "true") {
    renderManagedExercises();
    return;
  }

  managementSection.dataset.initialized = "true";

  // Add Exercise button.
  addButton.addEventListener("click", resetExerciseForm);

  // Save Exercise form.
  exerciseForm.addEventListener("submit", saveManagedExercise);

  // Search.
  searchInput?.addEventListener("input", renderManagedExercises);

  // Filters.
  languageFilter?.addEventListener("change", renderManagedExercises);
  difficultyFilter?.addEventListener("change", renderManagedExercises);

  // Edit and Delete buttons.
  tableBody.addEventListener("click", handleExerciseTableActions);

  renderManagedExercises();
}

/* ----------------------------------------------------------
   2. RESET EXERCISE FORM
---------------------------------------------------------- */

function resetExerciseForm() {
  const form = document.getElementById("manageExerciseForm");

  if (!form) return;

  form.reset();

  document.getElementById("manageExerciseId").value = "";

  const modalTitle = document.querySelector(
    "#manageExerciseModal .modal-title",
  );

  if (modalTitle) {
    modalTitle.textContent = "Add New Exercise";
  }

  const saveButton = document.getElementById("saveManagedExerciseButton");

  if (saveButton) {
    saveButton.innerHTML = '<i class="bi bi-plus-circle me-2"></i>Add Exercise';
  }

  const feedback = document.getElementById("manageExerciseFeedback");

  if (feedback) {
    feedback.textContent = "";
    feedback.className = "";
    feedback.style.display = "none";
  }
}

/* ----------------------------------------------------------
   3. RENDER EXERCISE MANAGEMENT TABLE
---------------------------------------------------------- */

function renderManagedExercises() {
  const tableBody = document.getElementById("adminExerciseTableBody");

  if (!tableBody || typeof CodifyStorage === "undefined") return;

  const exercises = CodifyStorage.getExercises() || [];

  const searchTerm = (
    document.getElementById("adminExerciseSearch")?.value || ""
  )
    .trim()
    .toLowerCase();

  const selectedLanguage =
    document.getElementById("adminLanguageFilter")?.value || "all";

  const selectedDifficulty =
    document.getElementById("adminDifficultyFilter")?.value || "all";

  // Apply search and filters.
  const filteredExercises = exercises.filter((exercise) => {
    const title = String(exercise.title || "").toLowerCase();
    const description = String(exercise.description || "").toLowerCase();

    const matchesSearch =
      title.includes(searchTerm) || description.includes(searchTerm);

    const matchesLanguage =
      selectedLanguage === "all" || exercise.language === selectedLanguage;

    const matchesDifficulty =
      selectedDifficulty === "all" ||
      exercise.difficulty === selectedDifficulty;

    return matchesSearch && matchesLanguage && matchesDifficulty;
  });

  // Update management statistics.
  updateExerciseManagementStatistics(exercises);

  // Empty state.
  const emptyState = document.getElementById("adminExerciseEmptyState");

  if (emptyState) {
    emptyState.hidden = filteredExercises.length > 0;
  }

  if (filteredExercises.length === 0) {
    tableBody.innerHTML = "";
    return;
  }

  // Generate table rows.
  tableBody.innerHTML = filteredExercises
    .map((exercise) => {
      const id = escapeHTML(String(exercise.id));
      const title = escapeHTML(exercise.title || "Untitled Exercise");
      const description = escapeHTML(exercise.description || "");
      const language = escapeHTML(getLanguageName(exercise.language));
      const difficulty = escapeHTML(
        String(exercise.difficulty || "beginner").toLowerCase(),
      );

      const points = Number(exercise.points) || 0;

      return `
            <tr>
                <td>
                    <div class="exercise-title-cell">${title}</div>
                    <small class="admin-exercise-description">
                        ${description}
                    </small>
                </td>

                <td>${language}</td>

                <td>
                    <span class="admin-difficulty-badge ${difficulty}">
                        ${capitalize(difficulty)}
                    </span>
                </td>

                <td>${points} pts</td>

                <td>
                    <div class="exercise-action-buttons">
                        <button
                            type="button"
                            class="btn btn-outline-primary btn-sm"
                            data-action="edit"
                            data-exercise-id="${id}"
                            title="Edit Exercise"
                        >
                            <i class="bi bi-pencil-square"></i>
                        </button>

                        <button
                            type="button"
                            class="btn btn-outline-danger btn-sm"
                            data-action="delete"
                            data-exercise-id="${id}"
                            title="Delete Exercise"
                        >
                            <i class="bi bi-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    })
    .join("");
}

/* ----------------------------------------------------------
   4. UPDATE EXERCISE MANAGEMENT STATISTICS
---------------------------------------------------------- */

function updateExerciseManagementStatistics(exercises) {
  const total = exercises.length;

  const beginner = exercises.filter(
    (exercise) => exercise.difficulty === "beginner",
  ).length;

  const intermediate = exercises.filter(
    (exercise) => exercise.difficulty === "intermediate",
  ).length;

  const advanced = exercises.filter(
    (exercise) => exercise.difficulty === "advanced",
  ).length;

  const statistics = {
    managedExerciseCount: total,
    managedBeginnerCount: beginner,
    managedIntermediateCount: intermediate,
    managedAdvancedCount: advanced,
  };

  Object.entries(statistics).forEach(([id, value]) => {
    const element = document.getElementById(id);

    if (element) {
      element.textContent = value;
    }
  });
}

/* ----------------------------------------------------------
   5. HANDLE EDIT AND DELETE ACTIONS
---------------------------------------------------------- */

function handleExerciseTableActions(event) {
  const button = event.target.closest("button[data-action]");

  if (!button) return;

  const action = button.dataset.action;
  const exerciseId = button.dataset.exerciseId;

  if (!exerciseId) return;

  if (action === "edit") {
    editManagedExercise(exerciseId);
  }

  if (action === "delete") {
    deleteManagedExercise(exerciseId);
  }
}

/* ----------------------------------------------------------
   6. EDIT EXERCISE
---------------------------------------------------------- */

function editManagedExercise(exerciseId) {
  const exercise = CodifyStorage.getExerciseById(exerciseId);

  if (!exercise) {
    alert("Exercise not found.");
    return;
  }

  resetExerciseForm();

  document.getElementById("manageExerciseId").value = exercise.id;
  document.getElementById("manageExerciseTitle").value = exercise.title || "";
  document.getElementById("manageExercisePoints").value = exercise.points || 0;
  document.getElementById("manageExerciseLanguage").value =
    exercise.language || "";
  document.getElementById("manageExerciseDifficulty").value =
    exercise.difficulty || "beginner";
  document.getElementById("manageExerciseDescription").value =
    exercise.description || "";

  document.getElementById("manageExerciseInstructions").value = Array.isArray(
    exercise.instructions,
  )
    ? exercise.instructions.join("\n")
    : exercise.instructions || "";

  document.getElementById("manageExerciseStarterCode").value =
    exercise.starterCode || "";

  document.getElementById("manageExerciseExpectedOutput").value =
    exercise.expectedOutput || "";

  const modalTitle = document.querySelector(
    "#manageExerciseModal .modal-title",
  );

  if (modalTitle) {
    modalTitle.textContent = "Edit Exercise";
  }

  const saveButton = document.getElementById("saveManagedExerciseButton");

  if (saveButton) {
    saveButton.innerHTML = '<i class="bi bi-save me-2"></i>Save Changes';
  }

  const modalElement = document.getElementById("manageExerciseModal");

  bootstrap.Modal.getOrCreateInstance(modalElement).show();
}

/* ----------------------------------------------------------
   7. SAVE NEW OR UPDATED EXERCISE
---------------------------------------------------------- */

function saveManagedExercise(event) {
  event.preventDefault();

  if (currentCodifyUser?.role !== "admin") {
    alert("You are not authorized to manage exercises.");
    return;
  }

  const exerciseId = document.getElementById("manageExerciseId").value;

  const title = document.getElementById("manageExerciseTitle").value.trim();
  const points = Number(document.getElementById("manageExercisePoints").value);
  const language = document.getElementById("manageExerciseLanguage").value;
  const difficulty = document.getElementById("manageExerciseDifficulty").value;

  const description = document
    .getElementById("manageExerciseDescription")
    .value.trim();

  const instructions = document
    .getElementById("manageExerciseInstructions")
    .value.split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const starterCode = document.getElementById(
    "manageExerciseStarterCode",
  ).value;

  const expectedOutput = document.getElementById(
    "manageExerciseExpectedOutput",
  ).value;

  const feedback = document.getElementById("manageExerciseFeedback");

  // Validate required fields.
  if (
    !title ||
    !language ||
    !difficulty ||
    !description ||
    instructions.length === 0 ||
    !expectedOutput.trim()
  ) {
    showExerciseFormFeedback(
      "Please complete all required fields.",
      "text-danger",
    );

    return;
  }

  if (!Number.isInteger(points) || points < 0) {
    showExerciseFormFeedback(
      "Points must be a non-negative whole number.",
      "text-danger",
    );

    return;
  }

  const exercises = CodifyStorage.getExercises() || [];

  const existingExercise = exerciseId
    ? exercises.find((exercise) => String(exercise.id) === String(exerciseId))
    : null;

  if (exerciseId && !existingExercise) {
    showExerciseFormFeedback(
      "The exercise you are editing could not be found.",
      "text-danger",
    );
    return;
  }

  // Create exercise object.
  const exerciseData = {
    ...(existingExercise || {}),
    id: existingExercise ? existingExercise.id : `custom-${Date.now()}`,
    title,
    points,
    language,
    difficulty,
    description,
    instructions,
    starterCode,
    expectedOutput,
  };

  let updatedExercises;

  if (existingExercise) {
    updatedExercises = exercises.map((exercise) =>
      String(exercise.id) === String(exerciseId) ? exerciseData : exercise,
    );
  } else {
    updatedExercises = [...exercises, exerciseData];
  }

  // Save to local storage.
  const saved = CodifyStorage.saveExercises(updatedExercises);

  if (saved === false) {
    showExerciseFormFeedback(
      "Unable to save the exercise. Please try again.",
      "text-danger",
    );
    return;
  }

  showExerciseFormFeedback(
    existingExercise
      ? "Exercise successfully updated!"
      : "Exercise successfully added!",
    "text-success",
  );

  // Refresh application data.
  refreshExerciseManagementData();

  // Close modal after saving.
  setTimeout(() => {
    const modalElement = document.getElementById("manageExerciseModal");

    bootstrap.Modal.getOrCreateInstance(modalElement).hide();

    resetExerciseForm();
  }, 700);
}

/* ----------------------------------------------------------
   8. DELETE EXERCISE
---------------------------------------------------------- */

function deleteManagedExercise(exerciseId) {
  if (currentCodifyUser?.role !== "admin") {
    alert("You are not authorized to delete exercises.");
    return;
  }

  const exercises = CodifyStorage.getExercises() || [];

  const exercise = exercises.find(
    (item) => String(item.id) === String(exerciseId),
  );

  if (!exercise) {
    alert("Exercise not found.");
    return;
  }

  const confirmed = confirm(
    `Are you sure you want to delete "${exercise.title}"?\n\n` +
      "This exercise will no longer appear in the exercise library.",
  );

  if (!confirmed) return;

  const updatedExercises = exercises.filter(
    (item) => String(item.id) !== String(exerciseId),
  );

  const saved = CodifyStorage.saveExercises(updatedExercises);

  if (saved === false) {
    alert("Unable to delete the exercise. Please try again.");
    return;
  }

  refreshExerciseManagementData();

  alert("Exercise successfully deleted.");
}

/* ----------------------------------------------------------
   9. REFRESH RELATED APPLICATION DATA
---------------------------------------------------------- */

function refreshExerciseManagementData() {
  renderManagedExercises();

  if (typeof renderExercises === "function") {
    renderExercises();
  }

  if (typeof initializeAdminStatistics === "function") {
    initializeAdminStatistics();
  }

  if (typeof initializeProgressOverview === "function") {
    initializeProgressOverview();
  }

  if (typeof initializeDashboardStatistics === "function") {
    initializeDashboardStatistics();
  }

  if (typeof initializeRecentActivity === "function") {
    initializeRecentActivity();
  }

  if (typeof initializeAchievements === "function") {
    initializeAchievements();
  }
}

/* ----------------------------------------------------------
   10. FORM FEEDBACK
---------------------------------------------------------- */

function showExerciseFormFeedback(message, className) {
  const feedback = document.getElementById("manageExerciseFeedback");

  if (!feedback) return;

  feedback.textContent = message;
  feedback.className = className;
  feedback.style.display = "block";
}

// ==========================================================
// END OF CODIFY APPLICATION CONTROLLER
// ==========================================================
