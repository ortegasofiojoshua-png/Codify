# AI Log

## Entry 1: December 7, 2026

- **User story:** US1 Implement Authentication and User Access
- **What I asked:** I asked the AI to implement user authentication, registration, login, session validation, and separate student and administrator access.
- **What the AI suggested:** I asked the AI to implement user authentication, registration, login, session validation, and separate student and administrator access.
- **What I changed or rejected, and why:** I chose a local storage-based implementation after encountering problems setting up Apache with XAMPP. I decided to continue development without a PHP/MySQL backend.
- **How I tested it:** I tested account registration and login, including the administrator access code. I also checked whether the dashboard displayed the appropriate access based on the account role.
- **What I learned:** Local storage can store application data in the browser, but it is not a secure replacement for server-side authentication and databases.

## Entry 2: December 8, 2026

- **User story:** US2 Review Existing System and Fix Errors
- **What I asked:** I asked the AI to review my existing Codify web application, inspect the HTML, JavaScript, and other project files, identify possible errors, and suggest the necessary code changes.
- **What the AI suggested:** The AI reviewed the existing code and identified areas for improvement, including application initialization, category and language filters, Monaco Editor lifecycle, exercise management, and session handling. It provided specific replacement code sections while preserving the existing application structure.
- **What I changed or rejected, and why:** I applied the suggested code improvements because they addressed potential errors and improved the reliability of the application. I avoided unnecessary changes to features that were already working.
- **How I tested it:** I checked whether the application loaded correctly, authentication and sessions worked, filters functioned, the coding editor opened properly, and exercise management remained operational. Result: Passed.
- **What I learned:** I learned the importance of reviewing existing code before adding new features and fixing potential issues without disrupting working functionality.

## Entry 3: December 9, 2026

- **User story:** US2 Progress Tracker and Judge0 Integration
- **What I asked:** I asked the AI to help me review and debug the progress tracker, Judge0 code runner, and Monaco Editor integration.
- **What the AI suggested:** The AI suggested verifying code execution, submission polling, test-case evaluation, and progress updates after successful exercise completion.
- **What I changed or rejected, and why:** I reviewed the existing code-runner.js and app.js implementations and investigated the Monaco Editor integration instead of replacing working code.
- **How I tested it:** Checked Judge0 initialization, dashboard statistics, completed exercises, points, streak, and accuracy – Partially passed. Test-case evaluation and editor behavior still need verification.
- **What I learned:** I learned that code execution, answer checking, and progress recording are separate processes that must work together.

## Entry 4: December 9, 2026

- **User story:** US4 Data Storage Integration and Verification
- **What I asked:** I asked the AI to help me audit Codify's localStorage and IndexedDB implementation, investigate storage errors, and verify data persistence.
- **What the AI suggested:** he AI suggested checking database initialization, verifying storage synchronization, and backing up existing browser data before making changes.
- **What I changed or rejected, and why:** created a backup of Codify's data and retained the existing storage implementation after confirming that IndexedDB and CodifyStorage were functioning.
- **How I tested it:** Checked localStorage records, IndexedDB connection, and asynchronous storage retrieval – Passed.
- **What I learned:** I learned how localStorage and IndexedDB can work together to maintain persistent application data.
