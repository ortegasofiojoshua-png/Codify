/*
==========================================================
 CODIFY - LOCAL STORAGE MANAGER
 File: storage.js
==========================================================
*/

const CodifyStorage = (() => {
  // 1. STORAGE KEYS
  const KEYS = {
    USERS: "codify_users",
    SESSION: "codify_session",
    EXERCISES: "codify_exercises",
    CHALLENGES: "codify_challenges",
    PROGRESS: "codify_progress",
    SUBMISSIONS: "codify_submissions",
    CHALLENGE_COMPLETIONS: "codify_challenge_completions",
    THEME: "codify-theme",
  };

  // 2. GENERAL STORAGE
  // Keep IndexedDB synchronized without changing
  // the synchronous localStorage API.
  let indexedDBWriteQueue = Promise.resolve();

  function mirrorToIndexedDB(operation, key, value) {
    if (typeof CodifyDatabase === "undefined") {
      return;
    }

    indexedDBWriteQueue = indexedDBWriteQueue
      .then(() => {
        if (operation === "set") {
          return CodifyDatabase.set(key, value);
        }

        if (operation === "remove") {
          return CodifyDatabase.remove(key);
        }
      })
      .catch((error) => {
        console.error("IndexedDB synchronization error:", error);
      });
  }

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

      mirrorToIndexedDB("set", key, value);

      return true;
    } catch (error) {
      console.error("Storage saving error:", error);
      return false;
    }
  }

  function remove(key) {
    try {
      localStorage.removeItem(key);

      mirrorToIndexedDB("remove", key);

      return true;
    } catch (error) {
      console.error("Storage removal error:", error);
      return false;
    }
  }

  // 3. USER MANAGEMENT
  function getUsers() {
    const users = get(KEYS.USERS);
    return Array.isArray(users) ? users : [];
  }

  function saveUsers(users) {
    return set(KEYS.USERS, users);
  }

  function findUser(identifier) {
    const normalized = String(identifier || "")
      .trim()
      .toLowerCase();

    return (
      getUsers().find(
        (user) =>
          String(user.username || "").toLowerCase() === normalized ||
          String(user.email || "").toLowerCase() === normalized,
      ) || null
    );
  }

  // 4. SESSION MANAGEMENT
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
    return remove(KEYS.SESSION);
  }

  // 5. EXERCISES
  function getExercises() {
    const exercises = get(KEYS.EXERCISES);
    return Array.isArray(exercises) ? exercises : [];
  }

  function saveExercises(exercises) {
    return set(KEYS.EXERCISES, exercises);
  }

  function getExerciseById(id) {
    return (
      getExercises().find((item) => String(item.id) === String(id)) || null
    );
  }

  // 6. PROGRAMMING CHALLENGES
  function getChallenges() {
    const challenges = get(KEYS.CHALLENGES);
    return Array.isArray(challenges) ? challenges : [];
  }

  function saveChallenges(challenges) {
    return set(KEYS.CHALLENGES, challenges);
  }

  function getChallengeById(id) {
    return (
      getChallenges().find((item) => String(item.id) === String(id)) || null
    );
  }

  // 7. STUDENT PROGRESS
  function getProgress() {
    const progress = get(KEYS.PROGRESS);

    return progress && typeof progress === "object" && !Array.isArray(progress)
      ? progress
      : {};
  }

  function saveProgress(progress) {
    return set(KEYS.PROGRESS, progress);
  }

  function getUserProgress(userId) {
    if (!userId) {
      return {
        completedExercises: [],
        points: 0,
        lastActivityDate: null,
        totalSubmissions: 0,
      };
    }

    const progress = getProgress();
    const userProgress = progress[userId] || {};

    return {
      ...userProgress,
      completedExercises: Array.isArray(userProgress.completedExercises)
        ? userProgress.completedExercises
        : [],
      points: Number(userProgress.points) || 0,
      lastActivityDate: userProgress.lastActivityDate || null,
      totalSubmissions: Number(userProgress.totalSubmissions) || 0,
    };
  }

  function updateUserProgress(userId, userProgress) {
    if (!userId || !userProgress) return false;

    const progress = getProgress();

    progress[userId] = {
      ...getUserProgress(userId),
      ...userProgress,
    };

    return saveProgress(progress);
  }

  function isExerciseCompleted(userId, exerciseId) {
    return getUserProgress(userId).completedExercises.some(
      (id) => String(id) === String(exerciseId),
    );
  }

  function getUserPoints(userId) {
    return getUserProgress(userId).points;
  }

  function getCompletedCount(userId) {
    return getUserProgress(userId).completedExercises.length;
  }

  // 8. SUBMISSION HISTORY
  function getSubmissions() {
    const submissions = get(KEYS.SUBMISSIONS);
    return Array.isArray(submissions) ? submissions : [];
  }

  function saveSubmissions(submissions) {
    return set(KEYS.SUBMISSIONS, submissions);
  }

  function addSubmission(submission) {
    if (!submission) return false;

    const submissions = getSubmissions();
    submissions.push(submission);

    return saveSubmissions(submissions);
  }

  function getUserSubmissions(userId) {
    if (!userId) return [];

    return getSubmissions().filter(
      (item) => String(item.userId) === String(userId),
    );
  }

  // 9. EXERCISE SUBMISSION AND POINTS
  function recordSubmission(userId, exercise, submission, isCorrect) {
    if (!userId || !exercise || !submission) {
      return {
        success: false,
        message: "Missing submission information.",
      };
    }

    const progress = getUserProgress(userId);
    const completedExercises = [...progress.completedExercises];

    const alreadyCompleted = completedExercises.some(
      (id) => String(id) === String(exercise.id),
    );

    let pointsEarned = 0;
    let completedNow = false;

    if (isCorrect && !alreadyCompleted) {
      completedExercises.push(exercise.id);
      pointsEarned = Math.max(0, Number(exercise.points) || 0);
      completedNow = true;
    }

    const submissionRecord = {
      ...submission,
      userId,
      exerciseId: exercise.id,
      exerciseTitle: exercise.title,
      language: exercise.language,
      status: isCorrect ? "completed" : "incorrect",
      isCorrect: Boolean(isCorrect),
      pointsEarned,
      submittedAt: submission.submittedAt || new Date().toISOString(),
    };

    const updatedProgress = {
      ...progress,
      completedExercises,
      points: progress.points + pointsEarned,
      lastActivityDate: new Date().toISOString(),
      totalSubmissions: progress.totalSubmissions + 1,
    };

    const submissions = getSubmissions();
    submissions.push(submissionRecord);

    const progressData = getProgress();
    progressData[userId] = updatedProgress;

    if (!saveSubmissions(submissions) || !saveProgress(progressData)) {
      console.error("Unable to save submission data.");

      return {
        success: false,
        message: "Unable to save submission or progress.",
      };
    }

    return {
      success: true,
      isCorrect: Boolean(isCorrect),
      completedNow,
      alreadyCompleted,
      pointsEarned,
      totalPoints: updatedProgress.points,
      completedCount: updatedProgress.completedExercises.length,
      progress: updatedProgress,
    };
  }

  // 10. CHALLENGE COMPLETIONS
  function getChallengeCompletions() {
    const completions = get(KEYS.CHALLENGE_COMPLETIONS);
    return Array.isArray(completions) ? completions : [];
  }

  function saveChallengeCompletions(completions) {
    return set(KEYS.CHALLENGE_COMPLETIONS, completions);
  }

  function getUserChallengeCompletions(userId) {
    if (!userId) return [];

    return getChallengeCompletions().filter(
      (item) => String(item.userId) === String(userId),
    );
  }

  function isChallengeCompleted(userId, challengeId, period) {
    if (!userId || !challengeId) return false;

    return getUserChallengeCompletions(userId).some(
      (item) =>
        String(item.challengeId) === String(challengeId) &&
        (!period || item.challengePeriod === period),
    );
  }

  function recordChallengeCompletion(userId, challenge, period) {
    if (!userId || !challenge || !challenge.id) {
      return {
        success: false,
        message: "Missing challenge information.",
      };
    }

    const challengePeriod =
      period || challenge.period || challenge.challengePeriod || "daily";

    const completions = getChallengeCompletions();

    const alreadyCompleted = completions.some(
      (item) =>
        String(item.userId) === String(userId) &&
        String(item.challengeId) === String(challenge.id) &&
        item.challengePeriod === challengePeriod,
    );

    if (alreadyCompleted) {
      return {
        success: true,
        alreadyCompleted: true,
        pointsEarned: 0,
      };
    }

    const pointsEarned = Math.max(0, Number(challenge.points) || 0);

    completions.push({
      userId,
      challengeId: challenge.id,
      challengeTitle: challenge.title || "Challenge",
      challengeType: challenge.type || "general",
      challengePeriod,
      pointsEarned,
      completedAt: new Date().toISOString(),
    });

    if (!saveChallengeCompletions(completions)) {
      return {
        success: false,
        message: "Unable to save challenge completion.",
      };
    }

    const progress = getUserProgress(userId);

    const updatedProgress = {
      ...progress,
      points: progress.points + pointsEarned,
      lastActivityDate: new Date().toISOString(),
    };

    if (!updateUserProgress(userId, updatedProgress)) {
      return {
        success: false,
        message: "Unable to update challenge points.",
      };
    }

    return {
      success: true,
      alreadyCompleted: false,
      pointsEarned,
      totalPoints: updatedProgress.points,
    };
  }

  // 11. STUDENT STATISTICS
  function getUserStatistics(userId) {
    const progress = getUserProgress(userId);
    const submissions = getUserSubmissions(userId);
    const challenges = getUserChallengeCompletions(userId);

    const successful = submissions.filter(
      (item) => item.isCorrect === true || item.status === "completed",
    ).length;

    return {
      completedExercises: progress.completedExercises.length,
      totalSubmissions: submissions.length,
      successfulSubmissions: successful,
      failedSubmissions: submissions.length - successful,
      totalPoints: progress.points,
      completedChallenges: new Set(challenges.map((item) => item.challengeId))
        .size,
    };
  }

  // ==========================================================
  // 12. ASYNCHRONOUS STORAGE API
  // IndexedDB primary, localStorage fallback
  // ==========================================================

  async function getAsync(key) {
    try {
      // Wait for pending localStorage-to-IndexedDB writes.
      await indexedDBWriteQueue;

      const value = await CodifyDatabase.get(key);

      if (value !== null) {
        return value;
      }

      // Fallback to localStorage if IndexedDB has no record.
      const rawValue = localStorage.getItem(key);

      if (rawValue === null) {
        return null;
      }

      let fallbackValue;

      try {
        fallbackValue = JSON.parse(rawValue);
      } catch {
        fallbackValue = rawValue;
      }

      await CodifyDatabase.set(key, fallbackValue);

      return fallbackValue;
    } catch (error) {
      console.error("IndexedDB read failed:", error);
      return get(key);
    }
  }

  async function setAsync(key, value) {
    try {
      await CodifyDatabase.set(key, value);

      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch (backupError) {
        console.warn("localStorage backup failed:", backupError);
      }

      return true;
    } catch (error) {
      console.error("IndexedDB write failed:", error);
      return set(key, value);
    }
  }

  async function removeAsync(key) {
    try {
      await CodifyDatabase.remove(key);
      localStorage.removeItem(key);

      return true;
    } catch (error) {
      console.error("IndexedDB removal failed:", error);
      return remove(key);
    }
  }

  // ==========================================================
  // ASYNC USER DATA FUNCTIONS
  // ==========================================================

  async function getSessionAsync() {
    return (await getAsync(KEYS.SESSION)) || null;
  }

  async function getExercisesAsync() {
    const exercises = await getAsync(KEYS.EXERCISES);
    return Array.isArray(exercises) ? exercises : [];
  }

  async function getUserProgressAsync(userId) {
    const defaultProgress = {
      completedExercises: [],
      points: 0,
      lastActivityDate: null,
      totalSubmissions: 0,
    };

    if (!userId) {
      return defaultProgress;
    }

    const progress = await getAsync(KEYS.PROGRESS);
    const userProgress = progress?.[userId] || {};

    return {
      ...userProgress,
      completedExercises: Array.isArray(userProgress.completedExercises)
        ? userProgress.completedExercises
        : [],
      points: Number(userProgress.points) || 0,
      lastActivityDate: userProgress.lastActivityDate || null,
      totalSubmissions: Number(userProgress.totalSubmissions) || 0,
    };
  }

  async function getUserSubmissionsAsync(userId) {
    if (!userId) return [];

    const submissions = await getAsync(KEYS.SUBMISSIONS);

    return (Array.isArray(submissions) ? submissions : []).filter(
      (item) => String(item.userId) === String(userId),
    );
  }

  async function getUserChallengeCompletionsAsync(userId) {
    if (!userId) return [];

    const completions = await getAsync(KEYS.CHALLENGE_COMPLETIONS);

    return (Array.isArray(completions) ? completions : []).filter(
      (item) => String(item.userId) === String(userId),
    );
  }

  // ==========================================================
  // 13. EXPORT FUNCTIONS
  // ==========================================================

  return {
    KEYS,

    get,
    set,
    remove,

    getAsync,
    setAsync,
    removeAsync,

    // Async session and exercise functions
    getSessionAsync,
    getExercisesAsync,

    // Async student progress functions
    getUserProgressAsync,
    getUserSubmissionsAsync,
    getUserChallengeCompletionsAsync,

    getUsers,
    saveUsers,
    findUser,

    saveSession,
    getSession,
    clearSession,

    getExercises,
    saveExercises,
    getExerciseById,

    getChallenges,
    saveChallenges,
    getChallengeById,

    getProgress,
    saveProgress,
    getUserProgress,
    updateUserProgress,
    isExerciseCompleted,
    getUserPoints,
    getCompletedCount,

    getSubmissions,
    saveSubmissions,
    addSubmission,
    getUserSubmissions,

    recordSubmission,

    getChallengeCompletions,
    saveChallengeCompletions,
    getUserChallengeCompletions,
    isChallengeCompleted,
    recordChallengeCompletion,

    getUserStatistics,
  };
})();
