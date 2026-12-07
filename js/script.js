/* =========================================================
   CODIFY - PUBLIC WEBSITE
   Main JavaScript: script.js

   FEATURES:
   01. Theme Management (Dark / Light Mode)
   02. Theme Persistence
   03. Theme Toggle Button
   04. Login Form Validation
   05. Registration Form Validation
   06. Admin Registration Field
   07. Modal Navigation
   08. Mobile Navigation
   09. Authentication Preparation
========================================================= */

/* =========================================================
   01. CONFIGURATION
========================================================= */

const Codify = {
  // Local storage key for theme preference
  themeKey: "codify-theme",

  // Default website theme
  defaultTheme: "dark",

  // Bootstrap modal IDs
  loginModal: "loginModal",
  registerModal: "registerModal",
};

/* =========================================================
   02. INITIALIZE WEBSITE
========================================================= */

document.addEventListener("DOMContentLoaded", () => {
  initializeTheme();
  initializeThemeToggle();

  initializeLoginForm();
  initializeRegistrationForm();

  initializeModalNavigation();
  initializeMobileNavigation();

  initializeForgotPassword();
});

/* =========================================================
   03. THEME MANAGEMENT
========================================================= */

/**
 * Apply the selected theme to the document.
 * Supports dark and light modes.
 */
function applyTheme(theme) {
  const selectedTheme = theme === "light" ? "light" : "dark";

  document.documentElement.setAttribute("data-theme", selectedTheme);

  // Save selected theme
  try {
    localStorage.setItem(Codify.themeKey, selectedTheme);
  } catch (error) {
    console.warn("Theme preference could not be saved.", error);
  }

  updateThemeButton(selectedTheme);
}

/**
 * Load the previously selected theme.
 * Dark mode is the default.
 */
function initializeTheme() {
  let savedTheme = Codify.defaultTheme;

  try {
    savedTheme = localStorage.getItem(Codify.themeKey) || Codify.defaultTheme;
  } catch (error) {
    console.warn("Theme preference could not be loaded.", error);
  }

  applyTheme(savedTheme);
}

/**
 * Create the theme toggle button.
 *
 * The button is inserted automatically into
 * the existing navigation bar.
 */
function initializeThemeToggle() {
  const navButtons = document.querySelector(".nav-buttons");

  if (!navButtons) return;

  // Avoid creating duplicate buttons
  if (document.getElementById("themeToggle")) return;

  const themeButton = document.createElement("button");

  themeButton.type = "button";
  themeButton.id = "themeToggle";
  themeButton.className = "btn btn-theme";

  themeButton.setAttribute("aria-label", "Switch website theme");

  themeButton.setAttribute("title", "Switch Dark / Light Mode");

  themeButton.innerHTML = `
        <i class="bi bi-sun-fill"></i>
    `;

  // Insert before the login button
  navButtons.insertBefore(themeButton, navButtons.firstChild);

  themeButton.addEventListener("click", toggleTheme);

  updateThemeButton(document.documentElement.getAttribute("data-theme"));
}

/**
 * Switch between dark and light themes.
 */
function toggleTheme() {
  const currentTheme = document.documentElement.getAttribute("data-theme");

  const newTheme = currentTheme === "dark" ? "light" : "dark";

  applyTheme(newTheme);
}

/**
 * Update the theme toggle icon.
 *
 * Dark mode displays a sun icon.
 * Light mode displays a moon icon.
 */
function updateThemeButton(theme) {
  const themeButton = document.getElementById("themeToggle");

  if (!themeButton) return;

  if (theme === "dark") {
    themeButton.innerHTML = `
            <i class="bi bi-sun-fill"></i>
        `;

    themeButton.setAttribute("aria-label", "Switch to light mode");

    themeButton.setAttribute("title", "Switch to Light Mode");
  } else {
    themeButton.innerHTML = `
            <i class="bi bi-moon-fill"></i>
        `;

    themeButton.setAttribute("aria-label", "Switch to dark mode");

    themeButton.setAttribute("title", "Switch to Dark Mode");
  }
}

/* =========================================================
   04. LOGIN FORM
========================================================= */

/**
 * Initialize the login form.
 *
 * Backend authentication will be integrated later.
 */
function initializeLoginForm() {
  const loginForm = document.getElementById("loginForm");

  if (!loginForm) return;

  loginForm.addEventListener("submit", (event) => {
    event.preventDefault();

    // Validate required fields
    if (!loginForm.checkValidity()) {
      loginForm.reportValidity();
      return;
    }

    const username = document.getElementById("loginUsername").value.trim();

    const password = document.getElementById("loginPassword").value;

    const rememberMe = document.getElementById("rememberMe").checked;

    // Basic empty field validation
    if (!username || !password) {
      showMessage("Please enter your username and password.", "warning");

      return;
    }

    /*
     * BACKEND INTEGRATION:
     *
     * Send the username, password, and rememberMe
     * value to your authentication API.
     *
     * Do not store passwords in localStorage.
     */

    console.log("Login form submitted.");

    showMessage(
      "The login form is ready. Backend authentication has not been connected yet.",
      "info",
    );
  });
}

/* =========================================================
   05. REGISTRATION FORM
========================================================= */

/**
 * Initialize the registration form.
 */
function initializeRegistrationForm() {
  const registerForm = document.getElementById("registerForm");

  if (!registerForm) return;

  initializeAccountType();

  registerForm.addEventListener("submit", (event) => {
    event.preventDefault();

    // Validate required fields
    if (!registerForm.checkValidity()) {
      registerForm.reportValidity();
      return;
    }

    // Get registration information
    const fullName = document.getElementById("registerFullName").value.trim();

    const username = document.getElementById("registerUsername").value.trim();

    const email = document.getElementById("registerEmail").value.trim();

    const password = document.getElementById("registerPassword").value;

    const confirmPassword = document.getElementById("confirmPassword").value;

    const accountType = document.getElementById("accountType").value;

    // Check required information
    if (
      !fullName ||
      !username ||
      !email ||
      !password ||
      !confirmPassword ||
      !accountType
    ) {
      showMessage("Please complete all required fields.", "warning");

      return;
    }

    // Check password confirmation
    if (password !== confirmPassword) {
      showMessage("Passwords do not match. Please try again.", "danger");

      document.getElementById("confirmPassword").focus();

      return;
    }

    // Check minimum password length
    if (password.length < 8) {
      showMessage(
        "Your password must contain at least 8 characters.",
        "warning",
      );

      return;
    }

    // Validate admin access code field
    if (accountType === "admin") {
      const adminCode = document.getElementById("adminAccessCode");

      if (!adminCode || !adminCode.value.trim()) {
        showMessage("Please enter the administrator access code.", "warning");

        adminCode?.focus();

        return;
      }

      /*
       * IMPORTANT:
       *
       * The access code must be verified by the backend.
       * A frontend-only check cannot securely authorize
       * administrator accounts.
       */
    }

    /*
     * BACKEND INTEGRATION:
     *
     * Submit registration information to the server.
     *
     * The backend must:
     * 1. Check whether the username already exists.
     * 2. Check whether the email already exists.
     * 3. Hash the password securely.
     * 4. Verify administrator access codes server-side.
     * 5. Create the account with the appropriate role.
     */

    console.log("Registration form submitted.");

    showMessage(
      "Registration form validated. Backend account creation has not been connected yet.",
      "info",
    );
  });
}

/* =========================================================
   06. ACCOUNT TYPE SELECTION
========================================================= */

/**
 * Display the administrator access code field
 * when the user selects Administrator.
 */
function initializeAccountType() {
  const accountType = document.getElementById("accountType");

  const registerPassword = document.getElementById("confirmPassword");

  if (!accountType || !registerPassword) return;

  accountType.addEventListener("change", () => {
    const selectedType = accountType.value;

    const existingAdminField = document.getElementById("adminCodeContainer");

    // Remove existing field
    if (existingAdminField) {
      existingAdminField.remove();
    }

    // Only display for administrator accounts
    if (selectedType === "admin") {
      const adminContainer = document.createElement("div");

      adminContainer.id = "adminCodeContainer";
      adminContainer.className = "mb-3";

      adminContainer.innerHTML = `

                <label for="adminAccessCode" class="form-label">
                    Administrator Access Code
                </label>

                <input
                    type="password"
                    class="form-control"
                    id="adminAccessCode"
                    name="adminAccessCode"
                    placeholder="Enter administrator access code"
                    autocomplete="off"
                    required
                >

                <small style="
                    display: block;
                    margin-top: 8px;
                    color: var(--text-muted);
                    font-size: 11px;
                ">
                    Administrator registration requires authorization.
                </small>

            `;

      // Insert after password confirmation
      registerPassword.parentElement.after(adminContainer);
    }
  });
}

/* =========================================================
   07. MODAL NAVIGATION
========================================================= */

/**
 * Handle switching between login and registration modals.
 *
 * Prevents both modals from overlapping.
 */
function initializeModalNavigation() {
  const modalLinks = document.querySelectorAll(
    '[data-bs-target="#loginModal"], ' + '[data-bs-target="#registerModal"]',
  );

  modalLinks.forEach((link) => {
    link.addEventListener("click", (event) => {
      const currentModal = link.closest(".modal");

      if (!currentModal) return;

      event.preventDefault();

      const targetSelector = link.getAttribute("data-bs-target");

      const targetModalElement = document.querySelector(targetSelector);

      if (!targetModalElement) return;

      const currentInstance = bootstrap.Modal.getInstance(currentModal);

      if (currentInstance) {
        currentModal.addEventListener(
          "hidden.bs.modal",
          () => {
            const targetInstance =
              bootstrap.Modal.getOrCreateInstance(targetModalElement);

            targetInstance.show();
          },
          { once: true },
        );

        currentInstance.hide();
      } else {
        const targetInstance =
          bootstrap.Modal.getOrCreateInstance(targetModalElement);

        targetInstance.show();
      }
    });
  });
}

/* =========================================================
   08. MOBILE NAVIGATION
========================================================= */

/**
 * Automatically close the mobile navigation menu
 * after clicking a navigation link.
 */
function initializeMobileNavigation() {
  const navbarCollapse = document.getElementById("mainNavbar");

  if (!navbarCollapse) return;

  const navigationLinks = navbarCollapse.querySelectorAll(".nav-link");

  navigationLinks.forEach((link) => {
    link.addEventListener("click", () => {
      if (navbarCollapse.classList.contains("show")) {
        const collapseInstance =
          bootstrap.Collapse.getOrCreateInstance(navbarCollapse);

        collapseInstance.hide();
      }
    });
  });
}

/* =========================================================
   09. FORGOT PASSWORD
========================================================= */

/**
 * Temporary forgot password handler.
 * Password recovery will be implemented with the backend.
 */
function initializeForgotPassword() {
  const forgotPasswordLink = document.querySelector(
    "#loginModal .auth-link[href='#']",
  );

  if (!forgotPasswordLink) return;

  // Only target the Forgot Password link
  if (
    !forgotPasswordLink.textContent.toLowerCase().includes("forgot password")
  ) {
    return;
  }

  forgotPasswordLink.addEventListener("click", (event) => {
    event.preventDefault();

    showMessage(
      "Password recovery will be available after backend integration.",
      "info",
    );
  });
}

/* =========================================================
   10. MESSAGE NOTIFICATION
========================================================= */

/**
 * Display a Bootstrap alert for user feedback.
 *
 * Types:
 * success
 * danger
 * warning
 * info
 */
function showMessage(message, type = "info") {
  // Remove previous notifications
  const existingAlert = document.getElementById("codifyNotification");

  if (existingAlert) {
    existingAlert.remove();
  }

  const notification = document.createElement("div");

  notification.id = "codifyNotification";

  notification.className = `alert alert-${type} alert-dismissible fade show`;

  notification.setAttribute("role", "alert");

  notification.style.cssText = `
        position: fixed;
        top: 95px;
        right: 25px;
        z-index: 2000;
        width: min(380px, calc(100% - 40px));
        box-shadow: var(--shadow-md);
        font-size: 13px;
        border-radius: 10px;
        animation: codifyNotificationIn 0.3s ease;
    `;

  notification.innerHTML = `

        <div class="d-flex align-items-center gap-2">

            <i class="bi bi-info-circle-fill"></i>

            <span class="flex-grow-1"></span>

        </div>

        <button
            type="button"
            class="btn-close"
            data-bs-dismiss="alert"
            aria-label="Close">
        </button>

    `;

  notification.querySelector("span").textContent = message;

  document.body.appendChild(notification);

  // Automatically remove notification after 5 seconds
  setTimeout(() => {
    if (notification.isConnected) {
      const alertInstance = bootstrap.Alert.getOrCreateInstance(notification);

      alertInstance.close();
    }
  }, 5000);
}

/* =========================================================
   11. THEME INITIALIZATION FOR PAGE NAVIGATION
========================================================= */

/**
 * Expose theme functionality for other scripts.
 *
 * This allows app.js to use the same theme system.
 */
window.CodifyTheme = {
  apply: applyTheme,

  toggle: toggleTheme,

  getCurrent: () => {
    return (
      document.documentElement.getAttribute("data-theme") || Codify.defaultTheme
    );
  },
};

/* =========================================================
   END OF CODIFY PUBLIC WEBSITE SCRIPT
========================================================= */
