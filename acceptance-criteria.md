# Acceptance Criteria

<!--
Acceptance criteria tell you when a user story is DONE. Each one must be testable: pass or fail.
Write 2–3 criteria for every user story using this format:

Given [a situation], when [the user does something], then [this should happen].

Tips:
- Number them under their story: AC1.1 and AC1.2 belong to US1.
- Describe what the user SEES, not how the code works.
- Include at least one "what if it goes wrong" case per story (empty input, no results).
- Avoid vague words like "fast," "nice," or "easy." Could a classmate test it and agree it passed?

Example:
## US1: View today's menu
- AC1.1: Given I open the App page, when it loads, then I see each dish with its name, photo and price.
- AC1.2: Given no dishes are added yet, when I open the menu, then I see "No dishes today yet."

AC - Acceptance Criteria
-->

### Feature: DASHBOARD

US1: As a user, I want to see a list of available coding exercises on my dashboard, so that I can see all the topics and problems I can practice.

- AC1.1: Given I am logged in and open the dashboard, when the page loads, then I see a list of available coding exercises with their titles, descriptions, and difficulty levels.
- AC1.2: Given coding exercises are displayed on the dashboard, when I select an exercise, then I am redirected to its exercise page where I can view the instructions and start practicing.
- AC1.3: Given there are no available coding exercises, when I open the dashboard, then I see a message indicating that no coding exercises are currently available.

### Feature: PROGRAMMING TEXT EDITOR

US2: As a student, I want to access a programming text editor for my selected coding exercise, so that I can write, test, and practice my programming skills.

- AC1.1: Given I have selected a coding exercise, when I open its exercise page, then I see a programming text editor where I can write and modify my code.
- AC1.2: Given I have entered valid code in the editor, when I click the "Run Code" button, then I see the execution output displayed in the results area.
- AC1.3: Given I attempt to run an empty or invalid code, when I click the "Run Code" button, then I see an appropriate error message or validation feedback instead of a successful execution result.

### Feature: VIEW CODING RESULTS

US3: As a student, I want to view the results of my submitted code to assess if my code meets the exercise criteria and to find errors.

- AC1.1: Given I have written my solution, when I click the "Submit" button, then the system evaluates my code against the requirements and expected results of the selected exercise.
- AC1.2: Given my submitted code meets all the exercise requirements, when the evaluation is completed, then I see a result indicating that my solution is correct.
- AC1.3: Given my submitted code does not meet the exercise requirements, when the evaluation is completed, then I see an incorrect result with relevant error messages or feedback identifying the mistakes.
