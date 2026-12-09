/*
==========================================================
 CODIFY - LOCAL STORAGE MANAGER
 File: storage.js

 FEATURES:
 1. User and session management
 2. Exercise library management
 3. Student progress management
 4. Submission history management
 5. Automatic points calculation
 6. Duplicate completion prevention
 7. Theme preference storage
 8. Programming Challenges storage
 9. Challenge completion tracking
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

    // Programming Challenges
    CHALLENGES: "codify_challenges",
    CHALLENGE_COMPLETIONS: "codify_challenge_completions",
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
    try {
      localStorage.removeItem(key);
      return true;
    } catch (error) {
      console.error("Storage removal error:", error);
      return false;
    }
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
    return remove(KEYS.SESSION);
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
  // 6. STUDENT PROGRESS MANAGEMENT
  // ======================================================

  function getProgress() {
    const progress = get(KEYS.PROGRESS);

    return progress && typeof progress === "object" && !Array.isArray(progress)
      ? progress
      : {};
  }

  function saveProgress(progress) {
    return set(KEYS.PROGRESS, progress);
  }

  // Return a consistent progress structure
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
    if (!userId || !userProgress) {
      return false;
    }

    const progress = getProgress();

    progress[userId] = {
      ...getUserProgress(userId),
      ...userProgress,
    };

    return saveProgress(progress);
  }

  // Check whether a student completed an exercise
  function isExerciseCompleted(userId, exerciseId) {
    const userProgress = getUserProgress(userId);

    return userProgress.completedExercises.some(
      (id) => String(id) === String(exerciseId),
    );
  }

  // Get the student's total points
  function getUserPoints(userId) {
    return getUserProgress(userId).points;
  }

  // Get the student's completed exercise count
  function getCompletedCount(userId) {
    return getUserProgress(userId).completedExercises.length;
  }

  // ======================================================
  // 7. PROGRAMMING CHALLENGES MANAGEMENT
  // ======================================================

  // Retrieve all programming challenges
  function getChallenges() {
    const challenges = get(KEYS.CHALLENGES);

    return Array.isArray(challenges) ? challenges : [];
  }

  // Save programming challenges
  function saveChallenges(challenges) {
    if (!Array.isArray(challenges)) {
      return false;
    }

    return set(KEYS.CHALLENGES, challenges);
  }

  // Retrieve a challenge using its ID
  function getChallengeById(challengeId) {
    return (
      getChallenges().find(
        (challenge) => String(challenge.id) === String(challengeId),
      ) || null
    );
  }

  // Retrieve all challenge completion records
  function getChallengeCompletions() {
    const completions = get(KEYS.CHALLENGE_COMPLETIONS);

    return Array.isArray(completions) ? completions : [];
  }

  // Save challenge completion records
  function saveChallengeCompletions(completions) {
    if (!Array.isArray(completions)) {
      return false;
    }

    return set(KEYS.CHALLENGE_COMPLETIONS, completions);
  }

  // Retrieve completions belonging to a specific student
  function getUserChallengeCompletions(userId) {
    if (!userId) return [];

    return getChallengeCompletions().filter(
      (completion) => String(completion.userId) === String(userId),
    );
  }

  // Check whether a student completed a challenge
  // during a particular challenge period
  function isChallengeCompleted(userId, challengeId, period) {
    if (!userId || !challengeId || !period) {
      return false;
    }

    return getChallengeCompletions().some(
      (completion) =>
        String(completion.userId) === String(userId) &&
        String(completion.challengeId) === String(challengeId) &&
        String(completion.challengePeriod) === String(period),
    );
  }

  // Record challenge completion and award points only once
  function recordChallengeCompletion(userId, challenge, period) {
    if (!userId || !challenge || !challenge.id || !period) {
      return {
        success: false,
        message: "Missing challenge completion information.",
      };
    }

    // Prevent duplicate rewards
    if (isChallengeCompleted(userId, challenge.id, period)) {
      return {
        success: true,
        alreadyCompleted: true,
        pointsEarned: 0,
        totalPoints: getUserPoints(userId),
        message: "This challenge has already been completed.",
      };
    }

    const progress = getUserProgress(userId);
    const pointsEarned = Math.max(0, Number(challenge.points) || 0);
    const now = new Date().toISOString();

    // Create completion record
    const completionRecord = {
      userId: userId,
      challengeId: challenge.id,
      challengeTitle: challenge.title || "Untitled Challenge",
      challengeType: challenge.type || "available",
      challengePeriod: period,
      pointsEarned: pointsEarned,
      completedAt: now,
    };

    // Update student progress
    const updatedProgress = {
      ...progress,
      points: progress.points + pointsEarned,
      lastActivityDate: now,
    };

    // Save completion record
    const completions = getChallengeCompletions();
    completions.push(completionRecord);

    const progressData = getProgress();
    progressData[userId] = updatedProgress;

    if (!saveProgress(progressData)) {
      return {
        success: false,
        message: "Unable to save student progress.",
      };
    }

    if (!saveChallengeCompletions(completions)) {
      // Restore previous progress if saving completion fails
      progressData[userId] = progress;
      saveProgress(progressData);

      return {
        success: false,
        message: "Unable to save challenge completion.",
      };
    }

    return {
      success: true,
      alreadyCompleted: false,
      pointsEarned: pointsEarned,
      totalPoints: updatedProgress.points,
      completion: completionRecord,
      progress: updatedProgress,
      message: "Challenge completed successfully!",
    };
  }

  // ======================================================
  // 8. SUBMISSION HISTORY MANAGEMENT
  // ======================================================

  function getSubmissions() {
    const submissions = get(KEYS.SUBMISSIONS);

    return Array.isArray(submissions) ? submissions : [];
  }

  function saveSubmissions(submissions) {
    return set(KEYS.SUBMISSIONS, submissions);
  }

  function addSubmission(submission) {
    if (!submission) {
      return false;
    }

    const submissions = getSubmissions();

    submissions.push(submission);

    return saveSubmissions(submissions);
  }

  // Get submissions belonging to a specific student
  function getUserSubmissions(userId) {
    if (!userId) return [];

    return getSubmissions().filter(
      (submission) => String(submission.userId) === String(userId),
    );
  }

  // ======================================================
  // 9. RECORD SUBMISSION AND AWARD POINTS
  // ======================================================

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

    // Award points only for the first correct completion
    if (isCorrect && !alreadyCompleted) {
      completedExercises.push(exercise.id);

      pointsEarned = Math.max(0, Number(exercise.points) || 0);

      completedNow = true;
    }

    // Prepare submission record
    const submissionRecord = {
      ...submission,

      userId: userId,

      exerciseId: exercise.id,

      exerciseTitle: exercise.title,

      language: exercise.language,

      status: isCorrect ? "completed" : "incorrect",

      isCorrect: Boolean(isCorrect),

      pointsEarned: pointsEarned,

      submittedAt: submission.submittedAt || new Date().toISOString(),
    };

    // Update student's progress
    const updatedProgress = {
      ...progress,

      completedExercises: completedExercises,

      points: progress.points + pointsEarned,

      lastActivityDate: new Date().toISOString(),

      totalSubmissions: progress.totalSubmissions + 1,
    };

    // Save submission history and progress
    const submissions = getSubmissions();

    submissions.push(submissionRecord);

    const progressData = getProgress();

    progressData[userId] = updatedProgress;

    const submissionsSaved = saveSubmissions(submissions);
    const progressSaved = saveProgress(progressData);

    if (!submissionsSaved || !progressSaved) {
      console.error("Unable to save complete submission data.");

      return {
        success: false,
        message: "Unable to save submission or progress.",
      };
    }

    return {
      success: true,

      isCorrect: Boolean(isCorrect),

      completedNow: completedNow,

      alreadyCompleted: alreadyCompleted,

      pointsEarned: pointsEarned,

      totalPoints: updatedProgress.points,

      completedCount: updatedProgress.completedExercises.length,

      progress: updatedProgress,
    };
  }

  // ======================================================
  // 10. EXPORT FUNCTIONS
  // ======================================================

  return {
    KEYS,

    // General
    get,
    set,
    remove,

    // Users
    getUsers,
    saveUsers,
    findUser,

    // Sessions
    saveSession,
    getSession,
    clearSession,

    // Exercises
    getExercises,
    saveExercises,
    getExerciseById,

    // Progress
    getProgress,
    saveProgress,
    getUserProgress,
    updateUserProgress,
    isExerciseCompleted,
    getUserPoints,
    getCompletedCount,

    // Programming Challenges
    getChallenges,
    saveChallenges,
    getChallengeById,
    getChallengeCompletions,
    saveChallengeCompletions,
    getUserChallengeCompletions,
    isChallengeCompleted,
    recordChallengeCompletion,

    // Submissions
    getSubmissions,
    saveSubmissions,
    addSubmission,
    getUserSubmissions,

    // Scoring
    recordSubmission,
  };
})();
