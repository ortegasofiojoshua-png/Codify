/*
==================================================
 CODIFY - APPLICATION CONTROLLER
 File: app.js
 Description: Handles sessions, account access,
              user information, and logout.
==================================================
*/

/* ==========================================
   1. INITIALIZE APPLICATION
========================================== */

document.addEventListener("DOMContentLoaded", function () {
  initializeApp();
});

/* ==========================================
   2. APPLICATION INITIALIZATION
========================================== */

function initializeApp() {
  const session = CodifyStorage.getSession();

  // Prevent unauthorized dashboard access.
  if (!session) {
    window.location.replace("index.html");
    return;
  }

  const user = CodifyStorage.getUsers().find(
    (account) => account.userId === session.userId,
  );

  // Check whether the account still exists and is active.
  if (!user || user.status !== "active") {
    CodifyStorage.clearSession();
    window.location.replace("index.html");
    return;
  }

  // Initialize dashboard information.
  displayUserInformation(user);
  initializeLogout();
  initializeRoleAccess(user);
}

/* ==========================================
   3. DISPLAY USER INFORMATION
========================================== */

function displayUserInformation(user) {
  const nameElements = document.querySelectorAll("[data-user-name]");

  const emailElements = document.querySelectorAll("[data-user-email]");

  const roleElements = document.querySelectorAll("[data-user-role]");

  nameElements.forEach((element) => {
    element.textContent = user.fullName;
  });

  emailElements.forEach((element) => {
    element.textContent = user.email;
  });

  roleElements.forEach((element) => {
    element.textContent = user.role === "admin" ? "Administrator" : "Student";
  });

  // Display initials.
  const initialsElements = document.querySelectorAll("[data-user-initials]");

  initialsElements.forEach((element) => {
    const initials = user.fullName
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((name) => name.charAt(0).toUpperCase())
      .join("");

    element.textContent = initials;
  });
}

/* ==========================================
   4. LOGOUT SYSTEM
========================================== */

function initializeLogout() {
  const logoutButtons = document.querySelectorAll("[data-logout]");

  logoutButtons.forEach((button) => {
    button.addEventListener("click", function (event) {
      event.preventDefault();

      const confirmed = confirm("Are you sure you want to log out?");

      if (!confirmed) return;

      CodifyStorage.clearSession();

      window.location.replace("index.html");
    });
  });
}

/* ==========================================
   5. ROLE-BASED ACCESS
========================================== */

function initializeRoleAccess(user) {
  const studentElements = document.querySelectorAll("[data-role='student']");

  const adminElements = document.querySelectorAll("[data-role='admin']");

  studentElements.forEach((element) => {
    element.hidden = user.role !== "student";
  });

  adminElements.forEach((element) => {
    element.hidden = user.role !== "admin";
  });
}
