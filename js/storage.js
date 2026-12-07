/*
==================================================
 CODIFY - LOCAL STORAGE MANAGER
 File: storage.js
 Description: Handles local application data.
==================================================
*/

const CodifyStorage = (() => {
  // Storage keys
  const KEYS = {
    USERS: "codify_users",
    SESSION: "codify_session",
    EXERCISES: "codify_exercises",
    PROGRESS: "codify_progress",
    SUBMISSIONS: "codify_submissions",
    THEME: "codify-theme",
  };

  // Retrieve stored data
  function get(key) {
    try {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.error("Storage retrieval error:", error);
      return null;
    }
  }

  // Save data
  function set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error("Storage saving error:", error);
      return false;
    }
  }

  // Remove data
  function remove(key) {
    localStorage.removeItem(key);
  }

  // Retrieve all registered users
  function getUsers() {
    return get(KEYS.USERS) || [];
  }

  // Save registered users
  function saveUsers(users) {
    return set(KEYS.USERS, users);
  }

  // Find account by username or email
  function findUser(identifier) {
    const users = getUsers();

    return (
      users.find(
        (user) =>
          user.username.toLowerCase() === identifier.toLowerCase() ||
          user.email.toLowerCase() === identifier.toLowerCase(),
      ) || null
    );
  }

  // Save current session
  function saveSession(user) {
    return set(KEYS.SESSION, {
      userId: user.userId,
      username: user.username,
      role: user.role,
      loggedInAt: new Date().toISOString(),
    });
  }

  // Get current session
  function getSession() {
    return get(KEYS.SESSION);
  }

  // Clear current session
  function clearSession() {
    remove(KEYS.SESSION);
  }

  // Export storage functions
  return {
    KEYS,
    get,
    set,
    remove,
    getUsers,
    saveUsers,
    findUser,
    saveSession,
    getSession,
    clearSession,
  };
})();
