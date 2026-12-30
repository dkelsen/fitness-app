Feature: The Owner can add an Exercise from the All Exercises list, and learn what the add button does

  @nominal @component
  Scenario: Pointing at the Add Exercise button shows its tooltip
    Given the Owner is on the All Exercises list page
    When the Owner points at the "Add Exercise" button
    Then the tooltip says "Add Exercise"

  @limit @component
  Scenario: The tooltip goes away after the pointer leaves
    Given the Owner is on the All Exercises list page, pointing at the "Add Exercise" button
    When the pointer moves away from the Add Exercise button
    Then the tooltip of the Add Exercise button goes away

  @nominal @component
  Scenario: A long press on the Add Exercise button shows its tooltip and opens nothing
    Given the Owner is on the All Exercises list page
    When the Owner holds "Add Exercise" down by touch
    Then the tooltip says "Add Exercise"
    And the "Add Exercise" sheet is closed

  @nominal @component
  Scenario: Tabbing to the Add Exercise button shows its tooltip
    Given the Owner is on the All Exercises list page
    When the Owner tabs to the "Add Exercise" button
    Then the tooltip says "Add Exercise"

  @nominal @component
  Scenario: The Owner starts a new Exercise from All Exercises, with an empty name
    Given the Owner is on the All Exercises list page
    When the Owner starts to add an Exercise
    Then the Owner is adding an Exercise with the name ""

  @nominal @component
  Scenario: Going Back stops adding an Exercise, and the Owner can start again
    Given the Owner is on the All Exercises list page
    And the Owner started to add an Exercise
    When the Owner goes Back
    Then the Owner is not adding an Exercise
    And the Owner can start to add an Exercise

  @violation @component
  Scenario: A release on the Add Exercise button after a press that started elsewhere opens nothing
    Given the Owner is on the All Exercises list page
    When a press starts outside "Add Exercise" and its release clicks it
    Then the "Add Exercise" sheet is closed

  @nominal @component
  Scenario: A script click on the Add Exercise button starts a new Exercise
    Given the Owner is on the All Exercises list page
    When a script clicks "Add Exercise"
    Then the Owner is adding an Exercise with the name ""

  @nominal @component
  Scenario: The Owner starts a new Exercise with the keyboard
    Given the Owner is on the All Exercises list page
    When the Owner tabs to the "Add Exercise" button
    And the Owner presses "Enter"
    Then the Owner is adding an Exercise with the name ""
