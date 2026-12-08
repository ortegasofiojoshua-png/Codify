# AI Log

<!--
This file is your record of how you worked with AI (Gemini, ChatGPT, or Claude).
Using AI is allowed. Hiding it is not. This log shows your instructor that YOU
reviewed, understood, and made decisions about your code.

WHEN to add an entry:
- Every time you use AI to plan, write, explain, or debug a part of your app.
- Add the entry right after that step works, BEFORE you commit. Don't write it all at the end.

HOW to write an entry:
- Copy the template below and fill it in. Newest entry at the bottom.
- Write in your own words. Short is fine, but be specific.
- "What I changed or rejected" is the most important part. Even small changes count:
  renaming a class, fixing a bug the AI made, simplifying code, or saying no to a suggestion.
- If you used the AI's code exactly as given, write why it was okay and what you checked.

TEMPLATE (copy from here):

## Entry [#]: [Date]
- **User story:** [US# and short title]
- **What I asked:** [Your prompt, or a short summary of it]
- **What the AI suggested:** [1–2 sentences summarizing the AI's answer]
- **What I changed or rejected, and why:** [Your decisions in your own words]
- **How I tested it:** [Which acceptance criteria you checked, and whether each passed]
- **What I learned:** [One new thing you now understand]

EXAMPLE:

## Entry 3: Nov 20, 2026
- **User story:** US1: View today's menu
- **What I asked:** "Show me how to display my menu array as cards on app.html."
- **What the AI suggested:** A forEach loop that builds the cards with innerHTML.
- **What I changed or rejected, and why:** Renamed `.item-card` to `.menu-card` to match
  my CSS. The AI forgot the empty menu case, so I asked for a hint and added a
  "No dishes today yet" message myself.
- **How I tested it:** AC1.1 passed (cards show name, photo, price). AC1.3 passed
  after my fix (empty message shows).
- **What I learned:** forEach runs the same code once for every item in an array.

Minimum of 5 meaningful AI logs.
-->

## Entry 1: December 7, 2026

- **User story:** Implement Authentication and User Access
- **What I asked:** I asked the AI to implement user authentication, registration, login, session validation, and separate student and administrator access.
- **What the AI suggested:** I asked the AI to implement user authentication, registration, login, session validation, and separate student and administrator access.
- **What I changed or rejected, and why:** I chose a local storage-based implementation after encountering problems setting up Apache with XAMPP. I decided to continue development without a PHP/MySQL backend.
- **How I tested it:** I tested account registration and login, including the administrator access code. I also checked whether the dashboard displayed the appropriate access based on the account role.
- **What I learned:** Local storage can store application data in the browser, but it is not a secure replacement for server-side authentication and databases.

## Entry 2: December 8, 2026

- **User story:** Review Existing System and Fix Errors
- **What I asked:** I asked the AI to review my existing Codify web application, inspect the HTML, JavaScript, and other project files, identify possible errors, and suggest the necessary code changes.
- **What the AI suggested:** The AI reviewed the existing code and identified areas for improvement, including application initialization, category and language filters, Monaco Editor lifecycle, exercise management, and session handling. It provided specific replacement code sections while preserving the existing application structure.
- **What I changed or rejected, and why:** I applied the suggested code improvements because they addressed potential errors and improved the reliability of the application. I avoided unnecessary changes to features that were already working.
- **How I tested it:** I checked whether the application loaded correctly, authentication and sessions worked, filters functioned, the coding editor opened properly, and exercise management remained operational. Result: Passed.
- **What I learned:** I learned the importance of reviewing existing code before adding new features and fixing potential issues without disrupting working functionality.
