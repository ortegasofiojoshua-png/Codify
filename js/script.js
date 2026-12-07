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

document.addEventListener("DOMContentLoaded", function () {
  initializeTheme();
  initializeThemeToggle();

  initializeLoginForm();
  initializeRegistrationForm();

  initializeAdminCodeField();

  initializeModalNavigation();
  initializeMobileNavigation();
  initializeForgotPassword();
});

/* ==========================================
   CODIFY AUTHENTICATION HELPERS
========================================== */

// Change this to your own administrator registration code.
// This is only a prototype restriction, NOT secure admin authorization.
const CODIFY_ADMIN_ACCESS_CODE = "ADMIN_2026";

// Generate a secure password hash using PBKDF2.
async function hashPassword(password, salt = null) {
  if (!window.crypto?.subtle) {
    throw new Error(
      "Secure password hashing is unavailable. Open Codify using localhost or VS Code Live Server.",
    );
  }

  const encoder = new TextEncoder();

  const actualSalt = salt
    ? Uint8Array.from(atob(salt), (char) => char.charCodeAt(0))
    : crypto.getRandomValues(new Uint8Array(16));

  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );

  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: actualSalt,
      iterations: 210000,
      hash: "SHA-256",
    },
    keyMaterial,
    256,
  );

  const hashArray = Array.from(new Uint8Array(derivedBits));

  const passwordHash = btoa(String.fromCharCode(...hashArray));

  const saltString = btoa(String.fromCharCode(...actualSalt));

  return {
    passwordHash,
    passwordSalt: saltString,
  };
}

// Compare a login password with its saved hash.
async function verifyPassword(password, user) {
  const result = await hashPassword(password, user.passwordSalt);

  return result.passwordHash === user.passwordHash;
}

// Generate a unique local account ID.
function generateUserId() {
  return "USR-" + Date.now() + "-" + Math.random().toString(36).substring(2, 8);
}

// Check for duplicate usernames and email addresses.
function isDuplicateAccount(username, email) {
  const users = CodifyStorage.getUsers();

  return users.some(
    (user) =>
      user.username.toLowerCase() === username.toLowerCase() ||
      user.email.toLowerCase() === email.toLowerCase(),
  );
}

// Close a Bootstrap modal.
function closeAuthModal(modalId) {
  const modalElement = document.getElementById(modalId);

  if (!modalElement || !window.bootstrap) return;

  const modal = bootstrap.Modal.getInstance(modalElement);

  if (modal) modal.hide();
}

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

  loginForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const identifier = document.getElementById("loginUsername").value.trim();

    const password = document.getElementById("loginPassword").value;

    if (!identifier || !password) {
      showMessage("Please enter your username/email and password.", "danger");
      return;
    }

    try {
      const user = CodifyStorage.findUser(identifier);

      if (!user) {
        showMessage(
          "Account not found. Please check your credentials.",
          "danger",
        );
        return;
      }

      const passwordIsValid = await verifyPassword(password, user);

      if (!passwordIsValid) {
        showMessage("Incorrect username/email or password.", "danger");
        return;
      }

      if (user.status !== "active") {
        showMessage("This account is currently inactive.", "danger");
        return;
      }

      // Create local login session.
      const sessionSaved = CodifyStorage.saveSession(user);

      if (!sessionSaved) {
        throw new Error("Unable to create login session.");
      }

      showMessage("Login successful! Welcome to Codify.", "success");

      // Redirect to the application dashboard.
      setTimeout(() => {
        window.location.href = "app.html";
      }, 700);
    } catch (error) {
      console.error("Login error:", error);

      showMessage(error.message || "An error occurred during login.", "danger");
    }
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

  registerForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const fullName = document.getElementById("registerFullName").value.trim();

    const username = document.getElementById("registerUsername").value.trim();

    const email = document.getElementById("registerEmail").value.trim();

    const password = document.getElementById("registerPassword").value;

    const confirmPassword = document.getElementById("confirmPassword").value;

    const accountType = document.getElementById("accountType").value;

    // Basic validation
    if (
      !fullName ||
      !username ||
      !email ||
      !password ||
      !confirmPassword ||
      !accountType
    ) {
      showMessage("Please complete all required fields.", "danger");
      return;
    }

    if (password.length < 8) {
      showMessage("Password must contain at least 8 characters.", "danger");
      return;
    }

    if (password !== confirmPassword) {
      showMessage("Passwords do not match.", "danger");
      return;
    }

    // Validate email format
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(email)) {
      showMessage("Please enter a valid email address.", "danger");
      return;
    }

    // Check administrator access code
    if (accountType === "admin") {
      const adminCode = document
        .getElementById("adminAccessCode")
        ?.value.trim();

      if (!adminCode || adminCode !== CODIFY_ADMIN_ACCESS_CODE) {
        showMessage("Invalid administrator access code.", "danger");
        return;
      }
    }

    // Prevent duplicate accounts
    if (isDuplicateAccount(username, email)) {
      showMessage("Username or email address is already registered.", "danger");
      return;
    }

    try {
      const { passwordHash, passwordSalt } = await hashPassword(password);

      const users = CodifyStorage.getUsers();

      const newUser = {
        userId: generateUserId(),
        fullName,
        username,
        email,
        passwordHash,
        passwordSalt,
        role: accountType,
        createdAt: new Date().toISOString(),
        status: "active",
      };

      users.push(newUser);

      const saved = CodifyStorage.saveUsers(users);

      if (!saved) {
        throw new Error("Unable to save the account.");
      }

      // Account successfully created.
      // Automatically log the user in.

      registerForm.reset();

      // Create an authenticated local session.
      const sessionSaved = CodifyStorage.saveSession(newUser);

      if (!sessionSaved) {
        throw new Error(
          "Account created, but login session could not be saved.",
        );
      }

      showMessage(
        "Account created successfully! Welcome to Codify.",
        "success",
      );

      // Close registration modal.
      closeAuthModal("registerModal");

      // Redirect directly to the dashboard.
      setTimeout(() => {
        window.location.href = "app.html";
      }, 700);
    } catch (error) {
      console.error("Registration error:", error);

      showMessage(error.message || "Registration failed.", "danger");
    }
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

/* ==========================================
   ADMIN ACCESS CODE FIELD
========================================== */

function initializeAdminCodeField() {
  const accountType = document.getElementById("accountType");

  if (!accountType) return;

  function updateAdminCodeField() {
    let adminCodeContainer = document.getElementById("adminCodeContainer");

    if (accountType.value === "admin") {
      if (!adminCodeContainer) {
        adminCodeContainer = document.createElement("div");

        adminCodeContainer.id = "adminCodeContainer";
        adminCodeContainer.className = "mb-3";

        adminCodeContainer.innerHTML = `
                    <label for="adminAccessCode" class="form-label">
                        Administrator Access Code
                    </label>

                    <input
                        type="password"
                        class="form-control"
                        id="adminAccessCode"
                        placeholder="Enter administrator access code"
                        autocomplete="off"
                        required
                    >

                    <small class="text-secondary">
                        Enter the authorized administrator registration code.
                    </small>
                `;

        const confirmPassword = document.getElementById("confirmPassword");

        if (confirmPassword) {
          confirmPassword
            .closest(".mb-3")
            .insertAdjacentElement("afterend", adminCodeContainer);
        }
      }
    } else {
      if (adminCodeContainer) {
        adminCodeContainer.remove();
      }
    }
  }

  accountType.addEventListener("change", updateAdminCodeField);

  // Check the initial selection.
  updateAdminCodeField();
}

/* =========================================================
   END OF CODIFY PUBLIC WEBSITE SCRIPT
========================================================= */
