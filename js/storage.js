/*
==========================================================
 CODIFY - LOCAL STORAGE MANAGER
 File: storage.js

 FEATURES:
 1. User and session management
 2. Exercise library management
 3. Student progress management
 4. Submission history management
 5. Theme preference storage
==========================================================
*/

const CodifyStorage = (() => {
  // ======================================================
  // 1. STORAGE KEYS
  // ======================================================

  const KEYS = {
    USERS: "codify_users",
    SESSION: "codify_session",
    EXERCISES: "codify_exercises",
    PROGRESS: "codify_progress",
    SUBMISSIONS: "codify_submissions",
    THEME: "codify-theme",
  };

  // ======================================================
  // 2. GENERAL STORAGE FUNCTIONS
  // ======================================================

  function get(key) {
    try {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.error("Storage retrieval error:", error);
      return null;
    }
  }

  function set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error("Storage saving error:", error);
      return false;
    }
  }

  function remove(key) {
    localStorage.removeItem(key);
  }

  // ======================================================
  // 3. USER MANAGEMENT
  // ======================================================

  function getUsers() {
    const users = get(KEYS.USERS);
    return Array.isArray(users) ? users : [];
  }

  function saveUsers(users) {
    return set(KEYS.USERS, users);
  }

  function findUser(identifier) {
    const normalizedIdentifier = String(identifier || "")
      .trim()
      .toLowerCase();

    return (
      getUsers().find((user) => {
        const username = String(user.username || "").toLowerCase();
        const email = String(user.email || "").toLowerCase();

        return (
          username === normalizedIdentifier || email === normalizedIdentifier
        );
      }) || null
    );
  }

  // ======================================================
  // 4. SESSION MANAGEMENT
  // ======================================================

  function saveSession(user) {
    return set(KEYS.SESSION, {
      userId: user.userId,
      username: user.username,
      role: user.role,
      loggedInAt: new Date().toISOString(),
    });
  }

  function getSession() {
    return get(KEYS.SESSION);
  }

  function clearSession() {
    remove(KEYS.SESSION);
  }

  // ======================================================
  // 5. EXERCISE MANAGEMENT
  // ======================================================

  function getExercises() {
    const exercises = get(KEYS.EXERCISES);
    return Array.isArray(exercises) ? exercises : [];
  }

  function saveExercises(exercises) {
    return set(KEYS.EXERCISES, exercises);
  }

  function getExerciseById(exerciseId) {
    return (
      getExercises().find((exercise) => exercise.id === exerciseId) || null
    );
  }

  // ======================================================
  // 6. STUDENT PROGRESS
  // ======================================================

  function getProgress() {
    const progress = get(KEYS.PROGRESS);
    return progress && typeof progress === "object" ? progress : {};
  }

  function saveProgress(progress) {
    return set(KEYS.PROGRESS, progress);
  }

  function getUserProgress(userId) {
    const progress = getProgress();
    return (
      progress[userId] || {
        completedExercises: [],
        points: 0,
        lastActivityDate: null,
      }
    );
  }

  function updateUserProgress(userId, userProgress) {
    const progress = getProgress();
    progress[userId] = userProgress;

    return saveProgress(progress);
  }

  // ======================================================
  // 7. SUBMISSION MANAGEMENT
  // ======================================================

  function getSubmissions() {
    const submissions = get(KEYS.SUBMISSIONS);
    return Array.isArray(submissions) ? submissions : [];
  }

  function saveSubmissions(submissions) {
    return set(KEYS.SUBMISSIONS, submissions);
  }

  function addSubmission(submission) {
    const submissions = getSubmissions();

    submissions.push(submission);

    return saveSubmissions(submissions);
  }

  // ======================================================
  // 8. EXPORT FUNCTIONS
  // ======================================================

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

    getExercises,
    saveExercises,
    getExerciseById,

    getProgress,
    saveProgress,
    getUserProgress,
    updateUserProgress,

    getSubmissions,
    saveSubmissions,
    addSubmission,
  };
})();
