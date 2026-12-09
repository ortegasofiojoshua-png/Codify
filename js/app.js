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
 9. Programming category filters
 10. Fullscreen exercise details modal
 11. Monaco Editor initialization and theme support
 12. Dashboard statistics and progress
 13. Recent activity and achievements
 14. Administrator exercise management
 15. Add, edit, delete, search, and filter exercises
==========================================================
*/

// ==========================================================
// 1. APPLICATION INITIALIZATION
// ==========================================================

document.addEventListener("DOMContentLoaded", initializeApp);

let currentCodifyUser = null;

let activeDifficultyFilter = "all";
let activeLanguageFilter = "all";
let activeCategoryFilter = "all";
let isSavingManagedExercise = false;

// ==========================================================
// PROGRAMMING CATEGORY CONFIGURATION
// ==========================================================

const CODIFY_CATEGORIES = [
  { id: "fundamentals", name: "Fundamentals" },
  { id: "operators", name: "Operators" },
  { id: "conditionals", name: "Conditional Statements" },
  { id: "loops", name: "Loops" },
  { id: "arrays", name: "Arrays" },
  { id: "functions", name: "Functions & Methods" },
  { id: "oop", name: "Object-Oriented Programming" },
  { id: "data-structures", name: "Data Structures" },
];

function getCategoryName(categoryId) {
  const category = CODIFY_CATEGORIES.find((item) => item.id === categoryId);

  return category ? category.name : "Fundamentals";
}

function isValidCategory(categoryId) {
  return CODIFY_CATEGORIES.some((category) => category.id === categoryId);
}

// ==========================================================
// MONACO EDITOR CONFIGURATION
// ==========================================================

let codifyMonacoEditor = null;
let codifyMonacoLoadPromise = null;

const MONACO_CDN_BASE =
  "https://cdn.jsdelivr.net/npm/monaco-editor@0.58.0/min/";

function loadMonacoEditor() {
  if (window.monaco && window.monaco.editor) {
    return Promise.resolve(window.monaco);
  }

  if (codifyMonacoLoadPromise) {
    return codifyMonacoLoadPromise;
  }

  if (
    typeof window.require !== "function" ||
    typeof window.require.config !== "function"
  ) {
    return Promise.reject(
      new Error(
        "Monaco Editor loader was not found. Check app.html script loading order.",
      ),
    );
  }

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

  window.require.config({
    paths: {
      vs: MONACO_CDN_BASE + "vs",
    },
  });

  codifyMonacoLoadPromise = new Promise((resolve, reject) => {
    window.require(
      ["vs/editor/editor.main"],
      function () {
        if (window.monaco?.editor) {
          resolve(window.monaco);
        } else {
          reject(
            new Error("Monaco loaded, but its editor API is unavailable."),
          );
        }
      },
      function (error) {
        reject(error);
      },
    );
  }).catch((error) => {
    codifyMonacoLoadPromise = null;
    console.error("Monaco loading failed:", error);
    throw error;
  });

  return codifyMonacoLoadPromise;
}

function getMonacoLanguage(language) {
  const languageMap = {
    java: "java",
    javascript: "javascript",
    c: "c",
    html: "html",
  };

  return languageMap[language] || "plaintext";
}

// ==========================================================
// 2. APPLICATION INITIALIZATION
// ==========================================================

function initializeApp() {
  console.log("Initializing Codify Dashboard...");

  // Check whether the storage script is available.
  if (typeof CodifyStorage === "undefined") {
    console.error(
      "CodifyStorage is unavailable. Check storage.js loading order.",
    );
    alert(
      "Unable to load Codify. Please refresh the page or check your application files.",
    );
    redirectToLogin();
    return;
  }

  const session = CodifyStorage.getSession();

  if (!session) {
    redirectToLogin();
    return;
  }

  const users = CodifyStorage.getUsers();

  const user = users.find((account) => account.userId === session.userId);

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
  initializeCategoryFilters();
  initializeExerciseDetails();

  // FEATURE 1: PROGRAMMING CHALLENGES
  initializeProgrammingChallenges();
  initializeDashboardStatistics();
  initializeProgressOverview();
  initializeRecentActivity();
  initializeAchievements();
  initializeAdminStatistics();
  initializeExerciseManagement();

  console.log("Codify Dashboard Ready!");
}

// ==========================================================
// 3. REDIRECT TO LOGIN
// ==========================================================

function redirectToLogin() {
  window.location.replace("index.html");
}

// ==========================================================
// 4. USER INFORMATION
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
// 5. ROLE-BASED ACCESS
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
// 6. LOGOUT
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
// 7. THEME SWITCHING
// ==========================================================

function initializeAppTheme() {
  const themeButton = document.getElementById("themeToggle");
  const savedTheme = localStorage.getItem("codify-theme") || "dark";

  applyAppTheme(savedTheme);

  if (!themeButton) return;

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

  if (window.monaco && codifyMonacoEditor) {
    window.monaco.editor.setTheme(theme === "dark" ? "vs-dark" : "vs");
  }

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
// 8. RESPONSIVE SIDEBAR
// ==========================================================

function initializeSidebar() {
  const sidebar = document.getElementById("sidebar");
  const menuToggle = document.getElementById("menuToggle");
  const sidebarClose = document.getElementById("sidebarClose");
  const overlay = document.getElementById("sidebarOverlay");

  if (!sidebar) return;

  function openSidebar() {
    sidebar.classList.add("active");
    overlay?.classList.add("active");
  }

  function closeSidebar() {
    sidebar.classList.remove("active");
    overlay?.classList.remove("active");
  }

  menuToggle?.addEventListener("click", openSidebar);
  sidebarClose?.addEventListener("click", closeSidebar);
  overlay?.addEventListener("click", closeSidebar);

  sidebar.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", closeSidebar);
  });
}

// ==========================================================
// 9. SIDEBAR NAVIGATION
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

      // Refresh progress whenever My Progress is opened.
      if (link.getAttribute("href") === "#progress") {
        initializeEnhancedProgressTracker();
      }
    });
  });
}

// ==========================================================
// 10. DEFAULT EXERCISE LIBRARY
// ==========================================================

function getDefaultExercises() {
  return [
    {
      id: "java-001",
      title: "Hello, World!",
      language: "java",
      category: "fundamentals",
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
      category: "operators",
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
      category: "conditionals",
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
    {
      id: "js-001",
      title: "Hello, JavaScript!",
      language: "javascript",
      category: "fundamentals",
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
      category: "operators",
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
      category: "conditionals",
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
    {
      id: "c-001",
      title: "Hello, World!",
      language: "c",
      category: "fundamentals",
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
      category: "operators",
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
      category: "conditionals",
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
    {
      id: "html-001",
      title: "Your First Webpage",
      language: "html",
      category: "fundamentals",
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
      category: "fundamentals",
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
      category: "fundamentals",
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
// 11. INITIALIZE EXERCISE LIBRARY
// ==========================================================

function initializeExerciseLibrary() {
  let exercises = CodifyStorage.getExercises() || [];

  if (exercises.length === 0) {
    exercises = getDefaultExercises();
    CodifyStorage.saveExercises(exercises);
  }

  // Assign a fallback category to older exercises.
  // Existing valid category assignments are preserved.
  let categoryUpdated = false;

  exercises = exercises.map((exercise) => {
    if (!isValidCategory(exercise.category)) {
      categoryUpdated = true;

      return {
        ...exercise,
        category: "fundamentals",
      };
    }

    return exercise;
  });

  if (categoryUpdated) {
    CodifyStorage.saveExercises(exercises);
  }

  updateLanguageExerciseCounts();
  renderExercises();
}

// ==========================================================
// 12. RENDER STUDENT EXERCISES
// ==========================================================

function renderExercises() {
  const exerciseList = document.getElementById("exerciseList");

  if (!exerciseList) return;

  const exercises = CodifyStorage.getExercises() || [];

  const filteredExercises = exercises.filter((exercise) => {
    const matchesDifficulty =
      activeDifficultyFilter === "all" ||
      exercise.difficulty === activeDifficultyFilter;

    const matchesLanguage =
      activeLanguageFilter === "all" ||
      exercise.language === activeLanguageFilter;

    const matchesCategory =
      activeCategoryFilter === "all" ||
      (exercise.category || "fundamentals") === activeCategoryFilter;

    return matchesDifficulty && matchesLanguage && matchesCategory;
  });

  if (filteredExercises.length === 0) {
    exerciseList.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">
          <i class="bi bi-search"></i>
        </div>
        <h3>No exercises found</h3>
        <p>Try selecting another difficulty, language, or category.</p>
      </div>
    `;

    return;
  }

  exerciseList.innerHTML = filteredExercises
    .map((exercise) => {
      const languageName = getLanguageName(exercise.language);
      const categoryName = getCategoryName(exercise.category || "fundamentals");

      const isCompleted = isExerciseCompleted(exercise.id);

      return `
        <article class="exercise-card">
          <div class="exercise-card-header">
            <span class="exercise-language">
              ${escapeHTML(languageName)}
            </span>

            <span class="exercise-difficulty difficulty-${escapeHTML(
              exercise.difficulty,
            )}">
              ${capitalize(exercise.difficulty)}
            </span>
          </div>

          <div class="exercise-card-body">
            <span class="exercise-category">
              <i class="bi bi-grid"></i>
              ${escapeHTML(categoryName)}
            </span>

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
// 13. DIFFICULTY FILTERS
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
// 14. PROGRAMMING LANGUAGE FILTERS
// ==========================================================

function initializeLanguageFilters() {
  document.querySelectorAll("[data-language]").forEach((link) => {
    link.addEventListener("click", () => {
      activeLanguageFilter = link.dataset.language;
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

  document.querySelectorAll('a[href="#all-exercises"]').forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();

      activeLanguageFilter = "all";
      activeDifficultyFilter = "all";
      activeCategoryFilter = "all";

      const categoryFilter = document.getElementById("exerciseCategoryFilter");

      if (categoryFilter) {
        categoryFilter.value = "all";
      }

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

function initializeCategoryFilters() {
  const categoryFilter = document.getElementById("exerciseCategoryFilter");

  if (!categoryFilter) return;

  categoryFilter.addEventListener("change", () => {
    activeCategoryFilter = categoryFilter.value;
    renderExercises();
  });
}

// ==========================================================
// 16. LANGUAGE EXERCISE COUNTS
// ==========================================================

function updateLanguageExerciseCounts() {
  const exercises = CodifyStorage.getExercises() || [];

  document.querySelectorAll("[data-language-count]").forEach((element) => {
    const language = element.dataset.languageCount;

    const count = exercises.filter(
      (exercise) => exercise.language === language,
    ).length;

    element.textContent = count;
  });
}

// ==========================================================
// 17. EXERCISE DETAILS MODAL INITIALIZATION
// ==========================================================

function initializeExerciseDetails() {
  const exerciseList = document.getElementById("exerciseList");

  if (!exerciseList) return;

  exerciseList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-view-exercise]");

    if (!button) return;

    const exerciseId = button.dataset.viewExercise;
    const exercise = CodifyStorage.getExerciseById(exerciseId);

    if (exercise) {
      openExerciseDetails(exercise);
    }
  });
}

// ==========================================================
// 18. EXERCISE DETAILS + MONACO CODE EDITOR
// THREE-PANEL WORKSPACE
// ==========================================================

function openExerciseDetails(exercise) {
  let modalElement = document.getElementById("exerciseDetailsModal");

  if (!modalElement) {
    modalElement = document.createElement("div");
    modalElement.id = "exerciseDetailsModal";
    modalElement.className = "modal fade";
    modalElement.tabIndex = -1;
    modalElement.setAttribute("aria-hidden", "true");

    document.body.appendChild(modalElement);
  }

  if (codifyMonacoEditor) {
    codifyMonacoEditor.dispose();
    codifyMonacoEditor = null;
  }

  const languageName = getLanguageName(exercise.language);
  const categoryName = getCategoryName(exercise.category || "fundamentals");

  modalElement.innerHTML = `
    <div class="modal-dialog">
      <div class="modal-content codify-workspace">

        <div class="modal-header">
          <div>
            <h5 class="modal-title fw-bold">
              ${escapeHTML(exercise.title)}
            </h5>

            <small class="text-muted">
              ${escapeHTML(languageName)} &bull;
              ${escapeHTML(categoryName)} &bull;
              ${escapeHTML(capitalize(exercise.difficulty))} &bull;
              ${Number(exercise.points) || 0} points
            </small>
          </div>

          <button
            type="button"
            class="btn-close"
            data-bs-dismiss="modal"
            aria-label="Close"
          ></button>
        </div>

        <div class="modal-body codify-workspace-body">

          <aside class="codify-problem-panel">
            <h5>Problem Description</h5>

            <p>${escapeHTML(exercise.description || "")}</p>

            <hr>

            <h5>Instructions</h5>

            <ol>
              ${(exercise.instructions || [])
                .map((item) => `<li>${escapeHTML(item)}</li>`)
                .join("")}
            </ol>

            <hr>

            <div class="expected-output-section">
              <h5>
                <i class="bi bi-check-circle"></i>
                Expected Output
              </h5>

              <pre>${escapeHTML(exercise.expectedOutput || "")}</pre>
            </div>
          </aside>

          <section class="codify-editor-panel">

            <div class="editor-toolbar">
              <span class="editor-file-name">
                <i class="bi bi-file-earmark-code"></i>
                Main.${
                  exercise.language === "java"
                    ? "java"
                    : exercise.language === "c"
                      ? "c"
                      : exercise.language === "html"
                        ? "html"
                        : "js"
                }
              </span>

              <div class="editor-buttons">
                <button
                  id="resetExerciseCode"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                >
                  <i class="bi bi-arrow-counterclockwise"></i>
                  Reset
                </button>

                <button
                  id="runExerciseCode"
                  type="button"
                  class="btn btn-sm btn-primary"
                  disabled
                >
                  <i class="bi bi-play-fill"></i>
                  Run
                </button>
              </div>
            </div>

            <div
              id="monacoEditorContainer"
              class="monaco-editor-container"
            ></div>
          </section>

          <aside class="codify-output-panel">

            <div class="output-header">
              <h5>
                <i class="bi bi-terminal"></i>
                Output & Console
              </h5>

              <button
                id="clearExerciseOutput"
                type="button"
                class="btn btn-sm btn-outline-secondary"
              >
                <i class="bi bi-trash"></i>
                Clear
              </button>
            </div>

            <label class="form-label">
              PROGRAM OUTPUT
            </label>

            <div
              id="exerciseOutput"
              class="exercise-output"
              role="status"
              aria-live="polite"
            >
              Your program output will appear here...
            </div>

            <hr>

            <label for="exerciseInput" class="form-label">
              <i class="bi bi-keyboard"></i>
              Custom Input (stdin)
            </label>

            <textarea
              id="challengeInput"
              class="form-control"
              rows="5"
              placeholder="Enter program input here..."
            ></textarea>
          </aside>

        </div>

        <div class="modal-footer">
          <button
            type="button"
            class="btn btn-outline-secondary"
            data-bs-dismiss="modal"
          >
            Close
          </button>

          <button
            id="submitExerciseCode"
            type="button"
            class="btn btn-success"
            disabled
          >
            <i class="bi bi-check-circle me-1"></i>
            Submit Answer
          </button>
        </div>

      </div>
    </div>
  `;

  const modal = bootstrap.Modal.getOrCreateInstance(modalElement);

  const runButton = modalElement.querySelector("#runExerciseCode");
  const submitButton = modalElement.querySelector("#submitExerciseCode");

  const outputConsole = modalElement.querySelector("#exerciseOutput");
  const inputField = modalElement.querySelector("#challengeInput");

  const resetButton = modalElement.querySelector("#resetExerciseCode");
  const clearButton = modalElement.querySelector("#clearExerciseOutput");

  // MONACO INITIALIZATION

  // --------------------------------------------------------
  // MONACO INITIALIZATION
  // --------------------------------------------------------

  let editorDisposed = false;

  function disposeCurrentEditor() {
    if (codifyMonacoEditor) {
      codifyMonacoEditor.dispose();
      codifyMonacoEditor = null;
    }

    editorDisposed = true;
  }

  modalElement.addEventListener(
    "shown.bs.modal",
    async function initializeEditor() {
      try {
        const editorContainer = modalElement.querySelector(
          "#monacoEditorContainer",
        );

        if (!editorContainer) {
          throw new Error("Monaco Editor container was not found.");
        }

        const monacoInstance = await loadMonacoEditor();

        if (!monacoInstance || !monacoInstance.editor) {
          throw new Error("Monaco Editor API is unavailable.");
        }

        // Check whether the modal is still open.
        if (
          !modalElement.classList.contains("show") ||
          !editorContainer.isConnected
        ) {
          return;
        }

        if (
          editorContainer.clientWidth === 0 ||
          editorContainer.clientHeight === 0
        ) {
          throw new Error(
            "The editor container has no dimensions. Check its CSS height.",
          );
        }

        // Dispose of any previous editor before creating another.
        if (codifyMonacoEditor) {
          codifyMonacoEditor.dispose();
          codifyMonacoEditor = null;
        }

        const editor = monacoInstance.editor.create(editorContainer, {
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

          minimap: {
            enabled: false,
          },

          lineNumbers: "on",
          roundedSelection: false,
          scrollBeyondLastLine: false,
          wordWrap: "on",
          tabSize: 4,
          insertSpaces: true,

          renderLineHighlight: "all",

          padding: {
            top: 15,
            bottom: 15,
          },

          cursorSmoothCaretAnimation: "on",
          suggestOnTriggerCharacters: true,
        });

        codifyMonacoEditor = editor;
        editorDisposed = false;

        requestAnimationFrame(() => {
          // Make sure this editor is still the active one.
          if (
            codifyMonacoEditor === editor &&
            !editorDisposed &&
            editorContainer.isConnected
          ) {
            editor.layout();
            editor.focus();
          }
        });

        runButton.disabled = false;
        submitButton.disabled = false;

        console.log("Monaco Editor initialized successfully.");
      } catch (error) {
        console.error("Monaco initialization error:", error);

        outputConsole.textContent =
          "Unable to initialize the code editor. " +
          error.message +
          " Please check your internet connection and editor configuration.";

        runButton.disabled = true;
        submitButton.disabled = true;
      }
    },
    { once: true },
  );

  // --------------------------------------------------------
  // DISPOSE EDITOR WHEN MODAL CLOSES
  // --------------------------------------------------------

  modalElement.addEventListener(
    "hidden.bs.modal",
    function disposeEditor() {
      disposeCurrentEditor();
    },
    { once: true },
  );

  // RUN CODE

  runButton.addEventListener("click", function () {
    if (!codifyMonacoEditor || editorDisposed) return;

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

  // SUBMIT ANSWER

  submitButton.addEventListener("click", () => {
    if (!codifyMonacoEditor || editorDisposed) return;

    window.dispatchEvent(
      new CustomEvent("codify:submit", {
        detail: {
          exercise,
          sourceCode: codifyMonacoEditor.getValue(),
          stdin: inputField.value,
        },
      }),
    );
  });
  // RESET CODE

  resetButton.addEventListener("click", function () {
    if (!codifyMonacoEditor || editorDisposed) return;

    if (confirm("Are you sure you want to reset your code?")) {
      codifyMonacoEditor.setValue(exercise.starterCode || "");
    }
  });

  // CLEAR OUTPUT

  clearButton.addEventListener("click", function () {
    outputConsole.textContent = "Your program output will appear here...";
  });

  modal.show();
}

// ==========================================================
// 19. DASHBOARD STATISTICS
// ==========================================================

async function initializeDashboardStatistics() {
  if (!currentCodifyUser) return;

  const userId = currentCodifyUser.userId;

  try {
    // Retrieve progress and submissions asynchronously.
    const [progress, submissions] = await Promise.all([
      CodifyStorage.getUserProgressAsync(userId),
      CodifyStorage.getUserSubmissionsAsync(userId),
    ]);

    // Prevent displaying outdated data if the user changes.
    if (currentCodifyUser?.userId !== userId) return;

    const completedExercises = Array.isArray(progress.completedExercises)
      ? progress.completedExercises
      : [];

    const totalSubmissions = submissions.length;

    const successfulSubmissions =
      submissions.filter(isSubmissionCorrect).length;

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

    console.log("Dashboard statistics loaded from async storage:", statistics);
  } catch (error) {
    console.error("Dashboard statistics loading failed:", error);
  }
}

// ==========================================================
// 20. SUBMISSION STATUS HELPER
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
// 21. LEARNING STREAK
// ==========================================================

function calculateLearningStreak(submissions) {
  if (!Array.isArray(submissions) || submissions.length === 0) {
    return 0;
  }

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

  if (activityDates.length === 0) return 0;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const todayString = getLocalDateString(today);

  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const yesterdayString = getLocalDateString(yesterday);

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
// 22. LOCAL DATE HELPER
// ==========================================================

function getLocalDateString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

// ==========================================================
// 23. PROGRESS OVERVIEW
// ==========================================================

// ==========================================================
// FEATURE 2: ENHANCED PROGRESS TRACKER
// ==========================================================

async function initializeEnhancedProgressTracker() {
  try {
    const session = await CodifyStorage.getSessionAsync();

    if (!session || !session.userId) {
      console.warn("No active student session found.");
      return;
    }

    const userId = session.userId;

    const [exercises, progress, submissions, challengeCompletions] =
      await Promise.all([
        CodifyStorage.getExercisesAsync(),
        CodifyStorage.getUserProgressAsync(userId),
        CodifyStorage.getUserSubmissionsAsync(userId),
        CodifyStorage.getUserChallengeCompletionsAsync(userId),
      ]);

    // Prevent updating the dashboard if the active user has changed.
    if (currentCodifyUser?.userId !== userId) {
      return;
    }

    const completedExercises = Array.isArray(progress.completedExercises)
      ? [...new Set(progress.completedExercises.map(String))]
      : [];

    const successfulSubmissions = submissions.filter(isSubmissionCorrect);

    const failedSubmissions = submissions.filter(
      (submission) => !isSubmissionCorrect(submission),
    );

    const completedCount = exercises.filter((exercise) =>
      completedExercises.includes(String(exercise.id)),
    ).length;

    const totalExercises = exercises.length;

    const overallPercentage =
      totalExercises > 0
        ? Math.round((completedCount / totalExercises) * 100)
        : 0;

    const summary = {
      exercises: completedCount,
      challenges: new Set(challengeCompletions.map((item) => item.challengeId))
        .size,
      submissions: submissions.length,
      successful: successfulSubmissions.length,
      failed: failedSubmissions.length,
      points: Number(progress.points) || 0,
      streak: calculateLearningStreak(submissions),
      percentage: overallPercentage,
    };

    const summaryElements = {
      progressExercisesCompleted: summary.exercises,
      progressChallengesCompleted: summary.challenges,
      progressTotalSubmissions: summary.submissions,
      progressSuccessfulSubmissions: summary.successful,
      progressFailedSubmissions: summary.failed,
      progressTotalPoints: summary.points,
      progressLearningStreak: summary.streak,
      progressOverallPercentage: summary.percentage + "%",
      progressCompletedCount: completedCount,
      progressAvailableCount: totalExercises,
    };

    Object.entries(summaryElements).forEach(([id, value]) => {
      const element = document.getElementById(id);

      if (element) {
        element.textContent = value;
      }
    });

    // Update the overall progress bar.
    updateProgressElement("overall", overallPercentage);

    // Update language and category statistics.
    renderProgressLanguageStatistics(
      exercises,
      completedExercises,
      submissions,
    );

    renderProgressCategoryStatistics(exercises, completedExercises);

    // Update progress charts.
    initializeProgressCharts("week");

    console.log(
      "Enhanced Progress Tracker loaded from async storage:",
      summary,
    );
  } catch (error) {
    console.error("Enhanced Progress Tracker loading failed:", error);
  }
}

// ==========================================================
// LANGUAGE STATISTICS
// ==========================================================

function renderProgressLanguageStatistics(
  exercises,
  completedExercises,
  submissions,
) {
  const container = document.getElementById("progressLanguageStatistics");

  const languages = [
    { id: "java", name: "Java" },
    { id: "javascript", name: "JavaScript" },
    { id: "c", name: "C Programming" },
    { id: "html", name: "HTML & CSS" },
  ];

  const completedSet = new Set(completedExercises);

  const statistics = languages.map((language) => {
    const languageExercises = exercises.filter(
      (exercise) => exercise.language === language.id,
    );

    const completed = languageExercises.filter((exercise) =>
      completedSet.has(exercise.id),
    ).length;

    const languageSubmissions = submissions.filter(
      (submission) => submission.language === language.id,
    );

    const successful = languageSubmissions.filter(isSubmissionCorrect).length;

    const percentage =
      languageExercises.length > 0
        ? Math.round((completed / languageExercises.length) * 100)
        : 0;

    const successRate =
      languageSubmissions.length > 0
        ? Math.round((successful / languageSubmissions.length) * 100)
        : 0;

    return {
      ...language,
      total: languageExercises.length,
      completed,
      submissions: languageSubmissions.length,
      successful,
      percentage,
      successRate,
    };
  });

  if (container) {
    if (statistics.every((item) => item.total === 0)) {
      container.innerHTML = `
        <div class="empty-state">
          <p>No language exercises are available yet.</p>
        </div>
      `;
    } else {
      container.innerHTML = statistics
        .filter((item) => item.total > 0)
        .map(
          (item) => `
          <div class="codify-progress-language">
            <div class="d-flex justify-content-between">
              <strong>${escapeHTML(item.name)}</strong>
              <span>${item.completed}/${item.total} completed</span>
            </div>

            <div class="progress mt-2">
              <div
                class="progress-bar"
                role="progressbar"
                style="width: ${item.percentage}%"
                aria-valuenow="${item.percentage}"
                aria-valuemin="0"
                aria-valuemax="100"
              ></div>
            </div>

            <small>
              ${item.submissions} submissions ·
              ${item.successful} successful ·
              ${item.successRate}% success rate
            </small>
          </div>
        `,
        )
        .join("");
    }
  }

  return statistics;
}

// ==========================================================
// CATEGORY STATISTICS
// ==========================================================

function renderProgressCategoryStatistics(exercises, completedExercises) {
  const container = document.getElementById("progressCategoryStatistics");

  const completedSet = new Set(completedExercises);

  const statistics = CODIFY_CATEGORIES.map((category) => {
    const categoryExercises = exercises.filter(
      (exercise) => exercise.category === category.id,
    );

    const completed = categoryExercises.filter((exercise) =>
      completedSet.has(exercise.id),
    ).length;

    const percentage =
      categoryExercises.length > 0
        ? Math.round((completed / categoryExercises.length) * 100)
        : 0;

    return {
      ...category,
      total: categoryExercises.length,
      completed,
      percentage,
    };
  });

  if (container) {
    const availableCategories = statistics.filter(
      (category) => category.total > 0,
    );

    if (availableCategories.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p>No categorized exercises are available yet.</p>
        </div>
      `;
    } else {
      container.innerHTML = availableCategories
        .map(
          (category) => `
          <div class="codify-progress-category">
            <div class="d-flex justify-content-between">
              <strong>${escapeHTML(category.name)}</strong>
              <span>
                ${category.completed}/${category.total}
              </span>
            </div>

            <div class="progress mt-2">
              <div
                class="progress-bar"
                role="progressbar"
                style="width: ${category.percentage}%"
                aria-valuenow="${category.percentage}"
                aria-valuemin="0"
                aria-valuemax="100"
              ></div>
            </div>

            <small>${category.percentage}% completed</small>
          </div>
        `,
        )
        .join("");
    }
  }

  return statistics;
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
// 24. RECENT ACTIVITY
// ==========================================================

async function initializeRecentActivity() {
  const activityList = document.getElementById("activityList");

  if (!activityList || !currentCodifyUser) return;

  try {
    const userId = currentCodifyUser.userId;

    const submissions = await CodifyStorage.getUserSubmissionsAsync(userId);

    // Prevent updating the wrong user's dashboard.
    if (currentCodifyUser?.userId !== userId) {
      return;
    }

    const recentSubmissions = submissions
      .filter((submission) => submission.submittedAt)
      .sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt))
      .slice(0, 5);

    if (recentSubmissions.length === 0) {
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

      console.log("Recent Activity loaded: no submissions.");
      return;
    }

    activityList.innerHTML = recentSubmissions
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
              <i class="bi ${passed ? "bi-check-circle" : "bi-code-slash"}"></i>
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

    console.log(
      "Recent Activity loaded from async storage:",
      recentSubmissions.length,
      "submissions",
    );
  } catch (error) {
    console.error("Recent Activity loading failed:", error);
  }
}

// ==========================================================
// 25. ACHIEVEMENTS
// ==========================================================

async function initializeAchievements() {
  if (!currentCodifyUser) return;

  try {
    const userId = currentCodifyUser.userId;

    const [progress, submissions] = await Promise.all([
      CodifyStorage.getUserProgressAsync(userId),
      CodifyStorage.getUserSubmissionsAsync(userId),
    ]);

    // Prevent updating the wrong user's dashboard.
    if (currentCodifyUser?.userId !== userId) {
      return;
    }

    const completedCount = Array.isArray(progress.completedExercises)
      ? progress.completedExercises.length
      : 0;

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

    console.log("Achievements loaded from async storage:", {
      completed: completedCount,
      streak,
      unlocked: achievements.filter((item) => item.unlocked).length,
      total: achievements.length,
    });
  } catch (error) {
    console.error("Achievements loading failed:", error);
  }
}

// ==========================================================
// 26. ADMINISTRATOR STATISTICS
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
// 27. EXERCISE COMPLETION CHECK
// ==========================================================

function isExerciseCompleted(exerciseId) {
  if (!currentCodifyUser) return false;

  const progress = CodifyStorage.getUserProgress(currentCodifyUser.userId);

  return (
    Array.isArray(progress.completedExercises) &&
    progress.completedExercises.includes(exerciseId)
  );
}

// ==========================================================
// 28. HELPER FUNCTIONS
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
  const text = String(value || "");

  return text.charAt(0).toUpperCase() + text.slice(1);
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
// 29. PREVENT UNAUTHORIZED DASHBOARD ACCESS
// ==========================================================

// ==========================================================
// 26. PREVENT UNAUTHORIZED DASHBOARD ACCESS
// ==========================================================

window.addEventListener("pageshow", function () {
  const currentPage = window.location.pathname;

  // Only validate sessions on the dashboard page.
  if (!currentPage.endsWith("app.html")) {
    return;
  }

  if (typeof CodifyStorage === "undefined") {
    redirectToLogin();
    return;
  }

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
  }
});

// ==========================================================
// 30. ADMIN EXERCISE MANAGEMENT INITIALIZATION
// ==========================================================

function initializeExerciseManagement() {
  const managementSection = document.getElementById("manage-exercises");

  if (!managementSection || currentCodifyUser?.role !== "admin") {
    return;
  }

  const exerciseForm = document.getElementById("manageExerciseForm");

  const addButton = document.getElementById("addExerciseButton");

  const searchInput = document.getElementById("adminExerciseSearch");

  const languageFilter = document.getElementById("adminLanguageFilter");

  const difficultyFilter = document.getElementById("adminDifficultyFilter");

  const categoryFilter = document.getElementById("adminCategoryFilter");

  const tableBody = document.getElementById("adminExerciseTableBody");

  if (!exerciseForm || !addButton || !tableBody) {
    console.error("Codify: Exercise management elements were not found.");

    return;
  }

  if (managementSection.dataset.initialized === "true") {
    renderManagedExercises();
    return;
  }

  managementSection.dataset.initialized = "true";

  addButton.addEventListener("click", resetExerciseForm);

  exerciseForm.addEventListener("submit", saveManagedExercise);

  searchInput?.addEventListener("input", renderManagedExercises);

  languageFilter?.addEventListener("change", renderManagedExercises);

  difficultyFilter?.addEventListener("change", renderManagedExercises);

  categoryFilter?.addEventListener("change", renderManagedExercises);

  tableBody.addEventListener("click", handleExerciseTableActions);

  renderManagedExercises();
}

// ==========================================================
// 31. RESET EXERCISE FORM
// ==========================================================

function resetExerciseForm() {
  const form = document.getElementById("manageExerciseForm");

  if (!form) return;

  form.reset();

  const idField = document.getElementById("manageExerciseId");

  if (idField) {
    idField.value = "";
  }

  const categoryField = document.getElementById("manageExerciseCategory");

  if (categoryField) {
    categoryField.value = "fundamentals";
  }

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

// ==========================================================
// 32. RENDER ADMIN EXERCISE TABLE
// ==========================================================

function renderManagedExercises() {
  const tableBody = document.getElementById("adminExerciseTableBody");

  if (!tableBody || typeof CodifyStorage === "undefined") {
    return;
  }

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

  const selectedCategory =
    document.getElementById("adminCategoryFilter")?.value || "all";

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

    const matchesCategory =
      selectedCategory === "all" ||
      (exercise.category || "fundamentals") === selectedCategory;

    return (
      matchesSearch && matchesLanguage && matchesDifficulty && matchesCategory
    );
  });

  updateExerciseManagementStatistics(exercises);

  const emptyState = document.getElementById("adminExerciseEmptyState");

  if (emptyState) {
    emptyState.hidden = filteredExercises.length > 0;
  }

  if (filteredExercises.length === 0) {
    tableBody.innerHTML = "";
    return;
  }

  // Detect whether the HTML table includes a Category column.
  const table = tableBody.closest("table");

  const headerCount = table ? table.querySelectorAll("thead th").length : 5;

  const hasCategoryColumn = headerCount >= 6;

  tableBody.innerHTML = filteredExercises
    .map((exercise) => {
      const id = escapeHTML(String(exercise.id));

      const title = escapeHTML(exercise.title || "Untitled Exercise");

      const description = escapeHTML(exercise.description || "");

      const language = escapeHTML(getLanguageName(exercise.language));

      const category = escapeHTML(
        getCategoryName(exercise.category || "fundamentals"),
      );

      const difficulty = escapeHTML(
        String(exercise.difficulty || "beginner").toLowerCase(),
      );

      const points = Number(exercise.points) || 0;

      return `
        <tr>
          <td>
            <div class="exercise-title-cell">
              ${title}
            </div>

            <small class="admin-exercise-description">
              ${description}
            </small>
          </td>

          <td>${language}</td>

          ${
            hasCategoryColumn
              ? `
                <td>
                  <span class="admin-category-badge">
                    ${category}
                  </span>
                </td>
              `
              : ""
          }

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

// ==========================================================
// 33. UPDATE EXERCISE MANAGEMENT STATISTICS
// ==========================================================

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

// ==========================================================
// 34. HANDLE EDIT AND DELETE ACTIONS
// ==========================================================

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

// ==========================================================
// 35. EDIT EXERCISE
// ==========================================================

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

  // Category selector is optional until added to app.html.
  const categoryField = document.getElementById("manageExerciseCategory");

  if (categoryField) {
    categoryField.value = isValidCategory(exercise.category)
      ? exercise.category
      : "fundamentals";
  }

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

  if (modalElement) {
    bootstrap.Modal.getOrCreateInstance(modalElement).show();
  }
}

// ==========================================================
// 36. SAVE NEW OR UPDATED EXERCISE
// ==========================================================

function saveManagedExercise(event) {
  event.preventDefault();

  // Prevent multiple submissions.
  if (isSavingManagedExercise) return;

  if (currentCodifyUser?.role !== "admin") {
    alert("You are not authorized to manage exercises.");
    return;
  }

  const form = document.getElementById("manageExerciseForm");
  const saveButton = document.getElementById("saveManagedExerciseButton");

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

  // Required-field validation.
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

  // Supported programming languages.
  const allowedLanguages = ["java", "javascript", "c", "html"];

  if (!allowedLanguages.includes(language)) {
    showExerciseFormFeedback(
      "Please select a valid programming language.",
      "text-danger",
    );
    return;
  }

  // Supported difficulty levels.
  const allowedDifficulties = ["beginner", "intermediate", "advanced"];

  if (!allowedDifficulties.includes(difficulty)) {
    showExerciseFormFeedback(
      "Please select a valid difficulty level.",
      "text-danger",
    );
    return;
  }

  // Points validation.
  if (!Number.isInteger(points) || points < 0) {
    showExerciseFormFeedback(
      "Points must be a non-negative whole number.",
      "text-danger",
    );
    return;
  }

  if (typeof CodifyStorage === "undefined") {
    showExerciseFormFeedback(
      "Storage is unavailable. Please refresh the page.",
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

  // Generate a unique ID for new exercises.
  let newExerciseId;

  if (existingExercise) {
    newExerciseId = existingExercise.id;
  } else {
    newExerciseId =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? `custom-${crypto.randomUUID()}`
        : `custom-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

    while (
      exercises.some(
        (exercise) => String(exercise.id) === String(newExerciseId),
      )
    ) {
      newExerciseId = `custom-${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 9)}`;
    }
  }

  const exerciseData = {
    ...(existingExercise || {}),

    id: newExerciseId,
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

  // Lock the save button.
  isSavingManagedExercise = true;

  if (saveButton) {
    saveButton.disabled = true;
    saveButton.textContent = "Saving...";
  }

  try {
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

    // Refresh related application data.
    refreshExerciseManagementData();

    setTimeout(() => {
      const modalElement = document.getElementById("manageExerciseModal");

      if (modalElement && typeof bootstrap !== "undefined") {
        bootstrap.Modal.getOrCreateInstance(modalElement).hide();
      }

      resetExerciseForm();
    }, 700);
  } catch (error) {
    console.error("Exercise save error:", error);

    showExerciseFormFeedback(
      "An unexpected error occurred while saving the exercise.",
      "text-danger",
    );
  } finally {
    isSavingManagedExercise = false;

    if (saveButton) {
      saveButton.disabled = false;

      saveButton.innerHTML = exerciseId
        ? '<i class="bi bi-save me-2"></i>Save Changes'
        : '<i class="bi bi-plus-circle me-2"></i>Add Exercise';
    }
  }
}

// ==========================================================
// 37. DELETE EXERCISE
// ==========================================================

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

// ==========================================================
// 38. REFRESH RELATED APPLICATION DATA
// ==========================================================

function refreshExerciseManagementData() {
  renderManagedExercises();
  renderExercises();

  updateLanguageExerciseCounts();

  initializeAdminStatistics();
  initializeProgressOverview();
  initializeEnhancedProgressTracker();
  initializeDashboardStatistics();
  initializeRecentActivity();
  initializeAchievements();
}

// ==========================================================
// 39. FORM FEEDBACK
// ==========================================================

function showExerciseFormFeedback(message, className) {
  const feedback = document.getElementById("manageExerciseFeedback");

  if (!feedback) return;

  feedback.textContent = message;
  feedback.className = className;
  feedback.style.display = "block";
}

// ==========================================================
// FEATURE 1: PROGRAMMING CHALLENGES
// ==========================================================

// ----------------------------------------------------------
// 1. DEFAULT PROGRAMMING CHALLENGES
// ----------------------------------------------------------

function getDefaultProgrammingChallenges() {
  return [
    {
      id: "daily-js-001",
      title: "Add Two Numbers",
      description:
        "Write a program that reads two numbers and displays their sum.",
      language: "javascript",
      category: "operators",
      difficulty: "beginner",
      points: 15,
      type: "daily",
      instructions: [
        "Read two numbers from standard input.",
        "Calculate their sum.",
        "Display the result using console.log().",
      ],
      starterCode: `const fs = require("fs");

const input = fs.readFileSync(0, "utf8").trim().split(/\\s+/).map(Number);

// Calculate and display the sum
`,
      testCases: [
        { input: "3 4", expectedOutput: "7", hidden: false },
        { input: "10 5", expectedOutput: "15", hidden: true },
      ],
    },
    {
      id: "weekly-js-001",
      title: "Even or Odd",
      description: "Determine whether an input number is even or odd.",
      language: "javascript",
      category: "conditionals",
      difficulty: "beginner",
      points: 30,
      type: "weekly",
      instructions: [
        "Read an integer from standard input.",
        "Use the modulo operator to check divisibility by 2.",
        "Display Even or Odd.",
      ],
      starterCode: `const fs = require("fs");

const number = Number(fs.readFileSync(0, "utf8").trim());

// Determine whether the number is even or odd
`,
      testCases: [
        { input: "8", expectedOutput: "Even", hidden: false },
        { input: "7", expectedOutput: "Odd", hidden: true },
      ],
    },
    {
      id: "available-js-001",
      title: "Find the Largest Number",
      description: "Read two numbers and display the larger value.",
      language: "javascript",
      category: "conditionals",
      difficulty: "beginner",
      points: 20,
      type: "available",
      instructions: [
        "Read two numbers from standard input.",
        "Compare the two numbers.",
        "Display the larger number.",
      ],
      starterCode: `const fs = require("fs");

const input = fs.readFileSync(0, "utf8").trim().split(/\\s+/).map(Number);

// Find and display the larger number
`,
      testCases: [
        { input: "12 8", expectedOutput: "12", hidden: false },
        { input: "5 20", expectedOutput: "20", hidden: true },
      ],
    },
  ];
}

// ----------------------------------------------------------
// 2. INITIALIZE PROGRAMMING CHALLENGES
// ----------------------------------------------------------

let activeChallengeTab = "daily";

function initializeProgrammingChallenges() {
  const challengeList = document.getElementById("challengeList");

  if (!challengeList || !currentCodifyUser) return;

  let challenges = CodifyStorage.getChallenges() || [];

  // Add default challenges only when the library is empty.
  if (challenges.length === 0) {
    challenges = getDefaultProgrammingChallenges();
    CodifyStorage.saveChallenges(challenges);
  }

  const challengeSection = document.getElementById("programming-challenges");

  if (challengeSection?.dataset.initialized === "true") {
    renderProgrammingChallenges();
    return;
  }

  if (challengeSection) {
    challengeSection.dataset.initialized = "true";
  }

  // Challenge tabs.
  document.querySelectorAll("[data-challenge-tab]").forEach((button) => {
    button.addEventListener("click", () => {
      activeChallengeTab = button.dataset.challengeTab;

      document.querySelectorAll("[data-challenge-tab]").forEach((tab) => {
        tab.classList.toggle(
          "active",
          tab.dataset.challengeTab === activeChallengeTab,
        );
      });

      renderProgrammingChallenges();
    });
  });

  // Challenge filters.
  [
    "challengeLanguageFilter",
    "challengeDifficultyFilter",
    "challengeCategoryFilter",
    "challengeTypeFilter",
    "challengeStatusFilter",
  ].forEach((id) => {
    document.getElementById(id)?.addEventListener("change", () => {
      renderProgrammingChallenges();
    });
  });

  // Start challenge buttons.
  challengeList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-start-challenge]");

    if (!button) return;

    const challengeId = button.dataset.startChallenge;

    const challenge = CodifyStorage.getChallengeById(challengeId);

    if (challenge) {
      openChallengeDetails(challenge);
    }
  });

  renderProgrammingChallenges();
}

// ----------------------------------------------------------
// 3. CHALLENGE PERIOD
// ----------------------------------------------------------

function getChallengePeriodForApp(challenge) {
  const today = new Date();

  if (challenge.type === "daily") {
    return getLocalDateString(today);
  }

  if (challenge.type === "weekly") {
    const monday = new Date(today);

    const day = monday.getDay();

    const difference = day === 0 ? -6 : 1 - day;

    monday.setDate(monday.getDate() + difference);

    return getLocalDateString(monday);
  }

  return "available";
}

// ----------------------------------------------------------
// 4. CHALLENGE COMPLETION CHECK
// ----------------------------------------------------------

function isProgrammingChallengeCompleted(challenge) {
  if (!currentCodifyUser) return false;

  const period = getChallengePeriodForApp(challenge);

  return CodifyStorage.isChallengeCompleted(
    currentCodifyUser.userId,
    challenge.id,
    period,
  );
}

// ----------------------------------------------------------
// 5. RENDER PROGRAMMING CHALLENGES
// ----------------------------------------------------------

function renderProgrammingChallenges() {
  const challengeList = document.getElementById("challengeList");

  if (!challengeList || !currentCodifyUser) return;

  const challenges = CodifyStorage.getChallenges() || [];

  const completions =
    CodifyStorage.getUserChallengeCompletions(currentCodifyUser.userId) || [];

  const completedIds = new Set(completions.map((item) => item.challengeId));

  const language =
    document.getElementById("challengeLanguageFilter")?.value || "all";

  const difficulty =
    document.getElementById("challengeDifficultyFilter")?.value || "all";

  const category =
    document.getElementById("challengeCategoryFilter")?.value || "all";

  const type = document.getElementById("challengeTypeFilter")?.value || "all";

  const status =
    document.getElementById("challengeStatusFilter")?.value || "all";

  const filteredChallenges = challenges.filter((challenge) => {
    const completed = completedIds.has(challenge.id);

    const matchesTab =
      activeChallengeTab === "completed"
        ? completed
        : challenge.type === activeChallengeTab;

    const matchesLanguage =
      language === "all" || challenge.language === language;

    const matchesDifficulty =
      difficulty === "all" || challenge.difficulty === difficulty;

    const matchesCategory =
      category === "all" || challenge.category === category;

    const matchesType = type === "all" || challenge.type === type;

    const matchesStatus =
      status === "all" ||
      (status === "completed" && completed) ||
      (status === "incomplete" && !completed);

    return (
      matchesTab &&
      matchesLanguage &&
      matchesDifficulty &&
      matchesCategory &&
      matchesType &&
      matchesStatus
    );
  });

  if (filteredChallenges.length === 0) {
    challengeList.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">
          <i class="bi bi-code-square"></i>
        </div>

        <h3>No challenges found</h3>

        <p>
          Try another tab or adjust your challenge filters.
        </p>
      </div>
    `;

    return;
  }

  challengeList.innerHTML = filteredChallenges
    .map((challenge) => {
      const completed = isProgrammingChallengeCompleted(challenge);

      return `
      <article class="exercise-card challenge-card">

        <div class="exercise-card-header">
          <span class="exercise-language">
            ${escapeHTML(getLanguageName(challenge.language))}
          </span>

          <span class="exercise-difficulty difficulty-${escapeHTML(
            challenge.difficulty,
          )}">
            ${escapeHTML(capitalize(challenge.difficulty))}
          </span>
        </div>

        <div class="exercise-card-body">

          <span class="exercise-category">
            <i class="bi bi-grid"></i>
            ${escapeHTML(getCategoryName(challenge.category))}
          </span>

          <h3>${escapeHTML(challenge.title)}</h3>

          <p>${escapeHTML(challenge.description)}</p>

          <span class="challenge-type">
            ${escapeHTML(capitalize(challenge.type))} Challenge
          </span>

        </div>

        <div class="exercise-card-footer">

          <span class="exercise-points">
            <i class="bi bi-lightning-charge"></i>
            ${Number(challenge.points) || 0} Points
          </span>

          <button
            type="button"
            class="btn-primary-custom exercise-start-button"
            data-start-challenge="${escapeHTML(challenge.id)}"
          >
            ${completed ? "Review Challenge" : "Start Challenge"}
            <i class="bi bi-arrow-right"></i>
          </button>

        </div>

        ${
          completed
            ? `<div class="challenge-completed-label">
                <i class="bi bi-check-circle"></i> Completed
              </div>`
            : ""
        }

      </article>
    `;
    })
    .join("");
}

// ----------------------------------------------------------
// 6. OPEN CHALLENGE WORKSPACE
// ----------------------------------------------------------

function openChallengeDetails(challenge) {
  let modalElement = document.getElementById("challengeDetailsModal");

  if (!modalElement) {
    modalElement = document.createElement("div");
    modalElement.id = "challengeDetailsModal";
    modalElement.className = "modal fade";
    modalElement.tabIndex = -1;
    modalElement.setAttribute("aria-hidden", "true");

    document.body.appendChild(modalElement);
  }

  if (codifyMonacoEditor) {
    codifyMonacoEditor.dispose();
    codifyMonacoEditor = null;
  }

  modalElement.innerHTML = `
    <div class="modal-dialog">
      <div class="modal-content codify-workspace">

        <div class="modal-header">
          <div>
            <h5 class="modal-title fw-bold">
              ${escapeHTML(challenge.title)}
            </h5>

            <small class="text-muted">
              ${escapeHTML(getLanguageName(challenge.language))}
              &bull;
              ${escapeHTML(capitalize(challenge.difficulty))}
              &bull;
              ${Number(challenge.points) || 0} points
            </small>
          </div>

          <button
            type="button"
            class="btn-close"
            data-bs-dismiss="modal"
            aria-label="Close"
          ></button>
        </div>

        <div class="modal-body codify-workspace-body">

          <aside class="codify-problem-panel">
            <h5>Challenge Description</h5>

            <p>${escapeHTML(challenge.description || "")}</p>

            <hr>

            <h5>Instructions</h5>

            <ol>
              ${(challenge.instructions || [])
                .map((item) => `<li>${escapeHTML(item)}</li>`)
                .join("")}
            </ol>

            <hr>

            <p>
              <i class="bi bi-lightbulb"></i>
              Complete the challenge and pass its test cases
              to earn points.
            </p>
          </aside>

          <section class="codify-editor-panel">

            <div class="editor-toolbar">

              <span class="editor-file-name">
                <i class="bi bi-file-earmark-code"></i>
                Main.${
                  challenge.language === "java"
                    ? "java"
                    : challenge.language === "c"
                      ? "c"
                      : "js"
                }
              </span>

              <div class="editor-buttons">

                <button
                  id="resetChallengeCode"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                >
                  <i class="bi bi-arrow-counterclockwise"></i>
                  Reset
                </button>

                <button
                  id="runChallengeCode"
                  type="button"
                  class="btn btn-sm btn-primary"
                  disabled
                >
                  <i class="bi bi-play-fill"></i>
                  Run
                </button>

              </div>
            </div>

            <div
              id="challengeMonacoEditor"
              class="monaco-editor-container"
            ></div>

          </section>

          <aside class="codify-output-panel">

            <div class="output-header">
              <h5>
                <i class="bi bi-terminal"></i>
                Output & Console
              </h5>

              <button
                id="clearChallengeOutput"
                type="button"
                class="btn btn-sm btn-outline-secondary"
              >
                <i class="bi bi-trash"></i>
                Clear
              </button>
            </div>

            <label class="form-label">PROGRAM OUTPUT</label>

            <div
              id="challengeOutput"
              class="exercise-output"
              role="status"
              aria-live="polite"
            >
              Your program output will appear here...
            </div>

            <hr>

            <label for="challengeInput" class="form-label">
              <i class="bi bi-keyboard"></i>
              Custom Input (stdin)
            </label>

            <textarea
              id="challengeInput"
              class="form-control"
              rows="5"
              placeholder="Enter program input here..."
            ></textarea>

          </aside>

        </div>

        <div class="modal-footer">

          <button
            type="button"
            class="btn btn-outline-secondary"
            data-bs-dismiss="modal"
          >
            Close
          </button>

          <button
            id="submitChallengeCode"
            type="button"
            class="btn btn-success"
            disabled
          >
            <i class="bi bi-check-circle me-1"></i>
            Submit Challenge
          </button>

        </div>

      </div>
    </div>
  `;

  const modal = bootstrap.Modal.getOrCreateInstance(modalElement);

  const runButton = modalElement.querySelector("#runChallengeCode");
  const submitButton = modalElement.querySelector("#submitChallengeCode");

  const outputConsole = modalElement.querySelector("#challengeOutput");

  const inputField = modalElement.querySelector("#challengeInput");

  const resetButton = modalElement.querySelector("#resetChallengeCode");

  const clearButton = modalElement.querySelector("#clearChallengeOutput");

  let editorDisposed = false;

  // Initialize Monaco when the modal becomes visible.
  modalElement.addEventListener(
    "shown.bs.modal",
    async function initializeChallengeEditor() {
      try {
        const editorContainer = modalElement.querySelector(
          "#challengeMonacoEditor",
        );

        const monacoInstance = await loadMonacoEditor();

        if (!monacoInstance || !monacoInstance.editor) {
          throw new Error("Monaco Editor failed to load.");
        }

        if (
          !modalElement.classList.contains("show") ||
          !editorContainer?.isConnected
        ) {
          return;
        }

        if (codifyMonacoEditor) {
          codifyMonacoEditor.dispose();
          codifyMonacoEditor = null;
        }

        const editor = monacoInstance.editor.create(editorContainer, {
          value: challenge.starterCode || "",
          language: getMonacoLanguage(challenge.language),

          theme:
            document.documentElement.dataset.theme === "light"
              ? "vs"
              : "vs-dark",

          automaticLayout: true,
          fontSize: 14,
          fontFamily: "Consolas, 'Courier New', monospace",

          minimap: { enabled: false },
          lineNumbers: "on",
          scrollBeyondLastLine: false,
          wordWrap: "on",
          tabSize: 4,

          padding: {
            top: 15,
            bottom: 15,
          },
        });

        codifyMonacoEditor = editor;
        console.log("EDITOR INITIAL CONTENT:", editor.getValue());

        editorDisposed = false;

        editor.layout();
        editor.focus();

        runButton.disabled = false;
        submitButton.disabled = false;

        console.log("Challenge Monaco Editor initialized.");
      } catch (error) {
        console.error("Challenge editor error:", error);

        outputConsole.textContent =
          "Unable to initialize Monaco Editor: " + error.message;
      }
    },
    { once: true },
  );

  // Dispose of Monaco when the challenge modal closes.
  modalElement.addEventListener(
    "hidden.bs.modal",
    function disposeChallengeEditor() {
      if (codifyMonacoEditor) {
        codifyMonacoEditor.dispose();
        codifyMonacoEditor = null;
      }

      editorDisposed = true;
    },
    { once: true },
  );

  // RUN CHALLENGE CODE.
  runButton.addEventListener("click", () => {
    if (!codifyMonacoEditor || editorDisposed) return;

    window.dispatchEvent(
      new CustomEvent("codify:run-challenge", {
        detail: {
          challenge,
          sourceCode: codifyMonacoEditor.getValue(),
          stdin: inputField.value,
        },
      }),
    );
  });

  // SUBMIT CHALLENGE.
  submitButton.addEventListener("click", () => {
    if (!codifyMonacoEditor || editorDisposed) return;
    console.log("CODE BEING SUBMITTED:\n", codifyMonacoEditor.getValue());

    window.dispatchEvent(
      new CustomEvent("codify:submit-challenge", {
        detail: {
          challenge,
          sourceCode: codifyMonacoEditor.getValue(),
          stdin: inputField.value,
        },
      }),
    );
  });

  // RESET CHALLENGE CODE.
  resetButton.addEventListener("click", () => {
    if (!codifyMonacoEditor || editorDisposed) return;

    if (confirm("Are you sure you want to reset your code?")) {
      codifyMonacoEditor.setValue(challenge.starterCode || "");
    }
  });

  // CLEAR CHALLENGE OUTPUT.
  clearButton.addEventListener("click", () => {
    outputConsole.textContent = "Your program output will appear here...";
  });

  modal.show();
}
// ======================================================
// PROGRESS OVERVIEW
// ======================================================

async function initializeProgressOverview() {
  if (!currentCodifyUser) return;

  try {
    const userId = currentCodifyUser.userId;

    const [exercises, progress] = await Promise.all([
      CodifyStorage.getExercisesAsync(),
      CodifyStorage.getUserProgressAsync(userId),
    ]);

    // Prevent updating the wrong user's dashboard.
    if (currentCodifyUser?.userId !== userId) {
      return;
    }

    const completedExercises = Array.isArray(progress.completedExercises)
      ? progress.completedExercises.map(String)
      : [];

    const totalExercises = exercises.length;

    const completedCount = completedExercises.filter((id) =>
      exercises.some((exercise) => String(exercise.id) === id),
    ).length;

    const percentage =
      totalExercises > 0
        ? Math.round((completedCount / totalExercises) * 100)
        : 0;

    // Update overall progress.
    updateProgressElement("overall", percentage);

    // Update individual language progress.
    ["java", "javascript", "c", "html"].forEach((language) => {
      const languageExercises = exercises.filter(
        (exercise) => exercise.language === language,
      );

      const completed = languageExercises.filter((exercise) =>
        completedExercises.includes(String(exercise.id)),
      ).length;

      const languagePercentage =
        languageExercises.length > 0
          ? Math.round((completed / languageExercises.length) * 100)
          : 0;

      updateProgressElement(language, languagePercentage);
    });

    console.log("Progress Overview loaded from async storage:", {
      completed: completedCount,
      total: totalExercises,
      percentage: percentage + "%",
    });
  } catch (error) {
    console.error("Progress Overview loading failed:", error);
  }
}

// ======================================================
// FEATURE 2: PROGRESS ACTIVITY CHARTS
// ======================================================

let codifyActivityChart = null;
let codifySubmissionChart = null;

async function initializeProgressCharts(range = "week") {
  if (!currentCodifyUser || typeof Chart === "undefined") {
    console.warn("Progress charts unavailable: user or Chart.js missing.");
    return;
  }

  try {
    const userId = currentCodifyUser.userId;

    const submissions = await CodifyStorage.getUserSubmissionsAsync(userId);

    // Prevent updating charts for a different logged-in user.
    if (currentCodifyUser?.userId !== userId) {
      return;
    }

    const activityCanvas = document.getElementById("progressActivityChart");

    const submissionCanvas = document.getElementById("progressSubmissionChart");

    if (!activityCanvas || !submissionCanvas) {
      console.warn("Progress chart canvas elements were not found.");
      return;
    }

    // Accept both weekly/monthly and week/month.
    const normalizedRange = ["month", "monthly"].includes(range)
      ? "month"
      : "week";

    const days = normalizedRange === "month" ? 30 : 7;

    const labels = [];
    const activityData = [];
    const successfulData = [];
    const failedData = [];

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let i = days - 1; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(today.getDate() - i);

      labels.push(
        date.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        }),
      );

      const dailySubmissions = submissions.filter((submission) => {
        const submittedDate = new Date(submission.submittedAt);

        return (
          !isNaN(submittedDate.getTime()) &&
          submittedDate.toDateString() === date.toDateString()
        );
      });

      const successful = dailySubmissions.filter(isSubmissionCorrect).length;

      const failed = dailySubmissions.length - successful;

      activityData.push(dailySubmissions.length);
      successfulData.push(successful);
      failedData.push(failed);
    }

    // Destroy previous chart instances.
    if (codifyActivityChart) {
      codifyActivityChart.destroy();
      codifyActivityChart = null;
    }

    if (codifySubmissionChart) {
      codifySubmissionChart.destroy();
      codifySubmissionChart = null;
    }

    // Coding activity line chart.
    codifyActivityChart = new Chart(activityCanvas, {
      type: "line",
      data: {
        labels,
        datasets: [
          {
            label: "Coding Activity",
            data: activityData,
            borderColor: "#6366f1",
            backgroundColor: "rgba(99, 102, 241, 0.15)",
            fill: true,
            tension: 0.35,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: {
            beginAtZero: true,
            ticks: { precision: 0 },
          },
        },
      },
    });

    // Successful and failed submissions bar chart.
    codifySubmissionChart = new Chart(submissionCanvas, {
      type: "bar",
      data: {
        labels,
        datasets: [
          {
            label: "Successful",
            data: successfulData,
            backgroundColor: "#22c55e",
          },
          {
            label: "Failed",
            data: failedData,
            backgroundColor: "#ef4444",
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: {
            beginAtZero: true,
            ticks: { precision: 0 },
          },
        },
      },
    });

    console.log("Progress charts loaded from async storage:", {
      range: normalizedRange,
      submissions: submissions.length,
    });
  } catch (error) {
    console.error("Progress charts loading failed:", error);
  }
}

// ==========================================================
// END OF CODIFY APPLICATION CONTROLLER
// ==========================================================
