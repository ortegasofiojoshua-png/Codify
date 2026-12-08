/*
==========================================================
 CODIFY - APPLICATION CONTROLLER
 File: app.js

 FEATURES:
 1. User authentication and session validation
 2. User information display
 3. Student and administrator access
 4. Logout functionality
 5. Dark and light theme switching
 6. Responsive sidebar navigation
 7. Dashboard initialization
==========================================================
*/

// ==========================================================
// 1. INITIALIZE APPLICATION
// ==========================================================

document.addEventListener("DOMContentLoaded", function () {
  initializeApp();
});

function initializeApp() {
  console.log("Initializing Codify Dashboard...");

  // Check whether a user is logged in.
  const session = CodifyStorage.getSession();

  if (!session) {
    redirectToLogin();
    return;
  }

  // Retrieve the actual user account.
  const users = CodifyStorage.getUsers();

  const user = users.find((account) => account.userId === session.userId);

  // Validate account.
  if (!user || user.status !== "active") {
    CodifyStorage.clearSession();
    redirectToLogin();
    return;
  }

  // Initialize dashboard features.
  displayUserInformation(user);
  initializeRoleAccess(user);
  initializeLogout();
  initializeAppTheme();
  initializeSidebar();
  initializeNavigation();
  initializeDashboardStatistics();

  console.log("Codify Dashboard Ready!");
}

// ==========================================================
// 2. REDIRECT TO LOGIN
// ==========================================================

function redirectToLogin() {
  window.location.replace("index.html");
}

// ==========================================================
// 3. DISPLAY USER INFORMATION
// ==========================================================

function displayUserInformation(user) {
  // Display full name.
  const nameElements = document.querySelectorAll("[data-user-name]");

  nameElements.forEach((element) => {
    element.textContent = user.fullName;
  });

  // Display email.
  const emailElements = document.querySelectorAll("[data-user-email]");

  emailElements.forEach((element) => {
    element.textContent = user.email;
  });

  // Display account role.
  const roleElements = document.querySelectorAll("[data-user-role]");

  roleElements.forEach((element) => {
    element.textContent = user.role === "admin" ? "Administrator" : "Student";
  });

  // Generate user initials.
  const initials = user.fullName
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((name) => name.charAt(0).toUpperCase())
    .join("");

  const initialsElements = document.querySelectorAll("[data-user-initials]");

  initialsElements.forEach((element) => {
    element.textContent = initials || "U";
  });

  // Display a personalized greeting if the element exists.
  const greeting = document.getElementById("welcomeName");

  if (greeting) {
    greeting.textContent = user.fullName;
  }
}

// ==========================================================
// 4. STUDENT AND ADMINISTRATOR ACCESS
// ==========================================================

function initializeRoleAccess(user) {
  const studentElements = document.querySelectorAll('[data-role="student"]');

  const adminElements = document.querySelectorAll('[data-role="admin"]');

  // Show student-only elements.
  studentElements.forEach((element) => {
    element.hidden = user.role !== "student";
  });

  // Show administrator-only elements.
  adminElements.forEach((element) => {
    element.hidden = user.role !== "admin";
  });

  // Display current role in the console.
  console.log("Logged-in role:", user.role);
}

// ==========================================================
// 5. LOGOUT FUNCTIONALITY
// ==========================================================

function initializeLogout() {
  const logoutButtons = document.querySelectorAll("[data-logout]");

  logoutButtons.forEach((button) => {
    button.addEventListener("click", function (event) {
      event.preventDefault();

      const confirmed = confirm("Are you sure you want to log out?");

      if (!confirmed) {
        return;
      }

      // Clear current session.
      CodifyStorage.clearSession();

      // Return to login page.
      window.location.replace("index.html");
    });
  });
}

// ==========================================================
// 6. APPLICATION THEME
// ==========================================================

function initializeAppTheme() {
  const themeButton = document.getElementById("themeToggle");

  // Retrieve saved theme.
  const savedTheme = localStorage.getItem("codify-theme") || "dark";

  applyAppTheme(savedTheme);

  if (themeButton) {
    updateAppThemeIcon(themeButton);

    themeButton.addEventListener("click", function () {
      const currentTheme = document.documentElement.getAttribute("data-theme");

      const newTheme = currentTheme === "dark" ? "light" : "dark";

      applyAppTheme(newTheme);

      updateAppThemeIcon(themeButton);
    });
  }
}

// Apply selected theme.
function applyAppTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  document.body.setAttribute("data-theme", theme);

  localStorage.setItem("codify-theme", theme);
}

// Update theme button icon.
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
// 7. SIDEBAR FUNCTIONALITY
// ==========================================================

function initializeSidebar() {
  const sidebar = document.getElementById("sidebar");
  const menuToggle = document.getElementById("menuToggle");
  const sidebarOverlay = document.getElementById("sidebarOverlay");

  if (!sidebar) {
    return;
  }

  // Open and close sidebar.
  if (menuToggle) {
    menuToggle.addEventListener("click", function () {
      sidebar.classList.toggle("active");

      if (sidebarOverlay) {
        sidebarOverlay.classList.toggle("active");
      }
    });
  }

  // Close sidebar using overlay.
  if (sidebarOverlay) {
    sidebarOverlay.addEventListener("click", function () {
      sidebar.classList.remove("active");
      sidebarOverlay.classList.remove("active");
    });
  }

  // Close sidebar after clicking a navigation link.
  const sidebarLinks = sidebar.querySelectorAll("a");

  sidebarLinks.forEach((link) => {
    link.addEventListener("click", function () {
      sidebar.classList.remove("active");

      if (sidebarOverlay) {
        sidebarOverlay.classList.remove("active");
      }
    });
  });
}

// ==========================================================
// 8. SIDEBAR NAVIGATION
// ==========================================================

function initializeNavigation() {
  const navigationLinks = document.querySelectorAll(".sidebar-nav a");

  navigationLinks.forEach((link) => {
    link.addEventListener("click", function () {
      // Remove active class from all links.
      navigationLinks.forEach((navLink) => {
        navLink.classList.remove("active");
      });

      // Activate clicked link.
      this.classList.add("active");
    });
  });
}

// ==========================================================
// 9. DASHBOARD STATISTICS
// ==========================================================

function initializeDashboardStatistics() {
  const statistics = {
    completed: 0,
    points: 0,
    streak: 0,
    accuracy: 0,
  };

  Object.entries(statistics).forEach(([key, value]) => {
    const element = document.querySelector(`[data-stat="${key}"]`);

    if (element) {
      element.textContent = value;
    }
  });
}

// ==========================================================
// 10. PREVENT UNAUTHORIZED DASHBOARD ACCESS
// ==========================================================

// Recheck the session when the user returns to the page.
window.addEventListener("pageshow", function () {
  const session = CodifyStorage.getSession();

  if (!session && window.location.pathname.endsWith("app.html")) {
    redirectToLogin();
  }
});

// ==========================================================
// END OF CODIFY APPLICATION CONTROLLER
// ==========================================================
