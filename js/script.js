// ==========================================================
// 1. CONFIGURATION
// ==========================================================

const CODIFY_ADMIN_ACCESS_CODE = "2026";

// ==========================================================
// 2. GENERAL HELPER FUNCTIONS
// ==========================================================

function showMessage(message, type = "info") {
  let messageContainer = document.getElementById("codifyMessage");

  if (!messageContainer) {
    messageContainer = document.createElement("div");
    messageContainer.id = "codifyMessage";

    messageContainer.style.position = "fixed";
    messageContainer.style.top = "20px";
    messageContainer.style.right = "20px";
    messageContainer.style.zIndex = "9999";
    messageContainer.style.maxWidth = "350px";

    document.body.appendChild(messageContainer);
  }

  const alert = document.createElement("div");

  alert.className = `alert alert-${type} shadow`;
  alert.style.marginBottom = "10px";
  alert.textContent = message;

  messageContainer.appendChild(alert);

  setTimeout(() => {
    alert.remove();
  }, 4000);
}

function closeAuthModal(modalId) {
  const modalElement = document.getElementById(modalId);

  if (!modalElement || typeof bootstrap === "undefined") {
    return;
  }

  const modal = bootstrap.Modal.getOrCreateInstance(modalElement);
  modal.hide();
}

function openAuthModal(modalId) {
  const modalElement = document.getElementById(modalId);

  if (!modalElement || typeof bootstrap === "undefined") {
    return;
  }

  const modal = bootstrap.Modal.getOrCreateInstance(modalElement);
  modal.show();
}

function generateUserId() {
  return (
    "USR-" +
    Date.now() +
    "-" +
    Math.random().toString(36).substring(2, 8).toUpperCase()
  );
}

// ==========================================================
// 3. PASSWORD HASHING
// ==========================================================

async function hashPassword(password, salt = null) {
  if (!window.crypto || !window.crypto.subtle) {
    throw new Error(
      "Secure password hashing is unavailable. Please run Codify using Live Server or localhost.",
    );
  }

  const encoder = new TextEncoder();

  let saltBytes;

  if (salt) {
    const binary = atob(salt);
    saltBytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  } else {
    saltBytes = window.crypto.getRandomValues(new Uint8Array(16));
  }

  const keyMaterial = await window.crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );

  const derivedBits = await window.crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: saltBytes,
      iterations: 210000,
      hash: "SHA-256",
    },
    keyMaterial,
    256,
  );

  const hashArray = new Uint8Array(derivedBits);

  const passwordHash = btoa(String.fromCharCode(...hashArray));

  const passwordSalt = btoa(String.fromCharCode(...saltBytes));

  return {
    passwordHash,
    passwordSalt,
  };
}

async function verifyPassword(password, user) {
  const result = await hashPassword(password, user.passwordSalt);

  return result.passwordHash === user.passwordHash;
}

// ==========================================================
// 4. THEME MANAGEMENT
// ==========================================================

function initializeTheme() {
  const savedTheme = localStorage.getItem("codify-theme") || "dark";

  applyTheme(savedTheme);

  let themeButton = document.getElementById("themeToggle");

  // Create theme button if it does not already exist.
  if (!themeButton) {
    const navButtons = document.querySelector(".nav-buttons");

    if (navButtons) {
      themeButton = document.createElement("button");

      themeButton.id = "themeToggle";
      themeButton.type = "button";
      themeButton.className = "btn-theme";
      themeButton.setAttribute("aria-label", "Toggle theme");

      navButtons.prepend(themeButton);
    }
  }

  if (themeButton) {
    updateThemeButton(themeButton);

    themeButton.addEventListener("click", function () {
      const currentTheme =
        document.documentElement.getAttribute("data-theme") || "dark";

      const newTheme = currentTheme === "dark" ? "light" : "dark";

      applyTheme(newTheme);
      updateThemeButton(themeButton);
    });
  }

  // Make theme functions accessible to other scripts.
  window.CodifyTheme = {
    apply: applyTheme,
    get: () => document.documentElement.getAttribute("data-theme") || "dark",
  };
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  document.body.setAttribute("data-theme", theme);

  localStorage.setItem("codify-theme", theme);
}

function updateThemeButton(button) {
  const currentTheme =
    document.documentElement.getAttribute("data-theme") || "dark";

  if (currentTheme === "dark") {
    button.innerHTML = '<i class="bi bi-sun"></i>';
    button.title = "Switch to Light Mode";
  } else {
    button.innerHTML = '<i class="bi bi-moon-stars"></i>';
    button.title = "Switch to Dark Mode";
  }
}

// ==========================================================
// 5. ADMINISTRATOR REGISTRATION FIELD
// ==========================================================

function initializeAdminCodeField() {
  const accountType = document.getElementById("accountType");

  if (!accountType) {
    return;
  }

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
          const parent = confirmPassword.closest(".mb-3");

          if (parent) {
            parent.insertAdjacentElement("afterend", adminCodeContainer);
          }
        }
      }
    } else {
      if (adminCodeContainer) {
        adminCodeContainer.remove();
      }
    }
  }

  accountType.addEventListener("change", updateAdminCodeField);

  updateAdminCodeField();
}

// ==========================================================
// 6. ACCOUNT VALIDATION
// ==========================================================

function isDuplicateAccount(username, email) {
  const users = CodifyStorage.getUsers();

  const normalizedUsername = username.trim().toLowerCase();
  const normalizedEmail = email.trim().toLowerCase();

  return users.some((user) => {
    const existingUsername = String(user.username || "")
      .trim()
      .toLowerCase();
    const existingEmail = String(user.email || "")
      .trim()
      .toLowerCase();

    return (
      existingUsername === normalizedUsername ||
      existingEmail === normalizedEmail
    );
  });
}

// ==========================================================
// 7. USER REGISTRATION
// ==========================================================

function initializeRegistrationForm() {
  const registerForm = document.getElementById("registerForm");

  if (!registerForm) {
    return;
  }

  registerForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const fullName = document.getElementById("registerFullName").value.trim();

    const username = document.getElementById("registerUsername").value.trim();

    const email = document.getElementById("registerEmail").value.trim();

    const password = document.getElementById("registerPassword").value;

    const confirmPassword = document.getElementById("confirmPassword").value;

    const accountType = document.getElementById("accountType").value;

    const adminCodeInput = document.getElementById("adminAccessCode");

    const adminCode = adminCodeInput ? adminCodeInput.value.trim() : "";

    // Check required fields.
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

    // Validate email.
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(email)) {
      showMessage("Please enter a valid email address.", "warning");
      return;
    }

    // Validate password length.
    if (password.length < 8) {
      showMessage("Password must contain at least 8 characters.", "warning");
      return;
    }

    // Confirm password.
    if (password !== confirmPassword) {
      showMessage("Passwords do not match.", "danger");
      return;
    }

    // Validate account type.
    if (!["student", "admin"].includes(accountType)) {
      showMessage("Please select a valid account type.", "warning");
      return;
    }

    // Administrator verification.
    if (accountType === "admin") {
      if (!adminCode) {
        showMessage("Please enter the administrator access code.", "warning");
        return;
      }

      if (adminCode !== CODIFY_ADMIN_ACCESS_CODE) {
        showMessage("Invalid administrator access code.", "danger");
        return;
      }
    }

    // Check duplicate username or email.
    if (isDuplicateAccount(username, email)) {
      showMessage("Username or email is already registered.", "warning");
      return;
    }

    const submitButton = registerForm.querySelector('button[type="submit"]');

    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = "Creating Account...";
    }

    try {
      // Hash password before saving.
      const passwordData = await hashPassword(password);

      const newUser = {
        userId: generateUserId(),
        fullName: fullName,
        username: username,
        email: email,

        passwordHash: passwordData.passwordHash,
        passwordSalt: passwordData.passwordSalt,

        role: accountType,
        createdAt: new Date().toISOString(),
        status: "active",
      };

      // Save the new account.
      const users = CodifyStorage.getUsers();

      users.push(newUser);

      const saved = CodifyStorage.saveUsers(users);

      if (!saved) {
        throw new Error("Unable to save your account.");
      }

      // Clear registration form.
      registerForm.reset();

      // Remove administrator code field.
      const adminContainer = document.getElementById("adminCodeContainer");

      if (adminContainer) {
        adminContainer.remove();
      }

      // Display success message.
      showMessage(
        "Account created successfully! Please log in to continue.",
        "success",
      );

      // Close registration modal.
      closeAuthModal("registerModal");

      // Open login modal.
      setTimeout(() => {
        openAuthModal("loginModal");
      }, 500);
    } catch (error) {
      console.error("Registration error:", error);

      showMessage(
        error.message || "Something went wrong during registration.",
        "danger",
      );
    } finally {
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent = "Create Account";
      }
    }
  });
}

// ==========================================================
// 8. USER LOGIN
// ==========================================================

function initializeLoginForm() {
  const loginForm = document.getElementById("loginForm");

  if (!loginForm) {
    return;
  }

  loginForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const identifier = document.getElementById("loginUsername").value.trim();

    const password = document.getElementById("loginPassword").value;

    if (!identifier || !password) {
      showMessage("Please enter your username/email and password.", "warning");
      return;
    }

    const submitButton = loginForm.querySelector('button[type="submit"]');

    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = "Logging In...";
    }

    try {
      // Find account.
      const user = CodifyStorage.findUser(identifier);

      if (!user) {
        showMessage(
          "Account not found. Please check your login details.",
          "danger",
        );
        return;
      }

      // Check account status.
      if (user.status !== "active") {
        showMessage("This account is currently inactive.", "danger");
        return;
      }

      // Verify password.
      const passwordIsValid = await verifyPassword(password, user);

      if (!passwordIsValid) {
        showMessage("Incorrect password. Please try again.", "danger");
        return;
      }

      // Save login session.
      const sessionSaved = CodifyStorage.saveSession(user);

      if (!sessionSaved) {
        throw new Error("Unable to create login session.");
      }

      // Clear login form.
      loginForm.reset();

      showMessage("Login successful! Welcome to Codify.", "success");

      // Redirect to dashboard.
      setTimeout(() => {
        window.location.href = "app.html";
      }, 500);
    } catch (error) {
      console.error("Login error:", error);

      showMessage(
        error.message || "An error occurred while logging in.",
        "danger",
      );
    } finally {
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent = "Login";
      }
    }
  });
}

// ==========================================================
// 9. MODAL SWITCHING
// ==========================================================

function initializeModalSwitching() {
  // Open registration modal from login modal.
  document.querySelectorAll("[data-open-register]").forEach((button) => {
    button.addEventListener("click", function (event) {
      event.preventDefault();

      closeAuthModal("loginModal");

      setTimeout(() => {
        openAuthModal("registerModal");
      }, 300);
    });
  });

  // Open login modal from registration modal.
  document.querySelectorAll("[data-open-login]").forEach((button) => {
    button.addEventListener("click", function (event) {
      event.preventDefault();

      closeAuthModal("registerModal");

      setTimeout(() => {
        openAuthModal("loginModal");
      }, 300);
    });
  });
}

// ==========================================================
// 10. FORGOT PASSWORD
// ==========================================================

function initializeForgotPassword() {
  const forgotPasswordLink = document.getElementById("forgotPassword");

  if (!forgotPasswordLink) {
    return;
  }

  forgotPasswordLink.addEventListener("click", function (event) {
    event.preventDefault();

    showMessage(
      "Password recovery is not available yet. Please contact the administrator.",
      "info",
    );
  });
}

// ==========================================================
// 11. MOBILE NAVIGATION
// ==========================================================

function initializeMobileNavigation() {
  const menuToggle = document.getElementById("menuToggle");
  const navbar = document.querySelector(".navbar-collapse");

  if (!menuToggle || !navbar) {
    return;
  }

  menuToggle.addEventListener("click", function () {
    navbar.classList.toggle("show");
  });
}

// ==========================================================
// 12. INITIALIZE ALL FUNCTIONS
// ==========================================================

document.addEventListener("DOMContentLoaded", function () {
  console.log("Codify initialized successfully.");

  // Initialize theme.
  initializeTheme();

  // Initialize registration.
  initializeAdminCodeField();
  initializeRegistrationForm();

  // Initialize login.
  initializeLoginForm();

  // Initialize modal switching.
  initializeModalSwitching();

  // Initialize other interactions.
  initializeForgotPassword();
  initializeMobileNavigation();
});
