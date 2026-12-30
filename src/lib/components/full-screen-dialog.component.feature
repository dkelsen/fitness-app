Feature: A full-screen dialog can show a subtitle, and in a step a ← back in place of ✕

  @nominal @component
  Scenario: A subtitle shows under the title
    Given a full-screen dialog "Bench Press" with the subtitle "Chest"
    Then the dialog "Bench Press" shows "Chest" under its title
    And the dialog is named "Bench Press"

  @nominal @component
  Scenario: With no subtitle, the dialog shows only its title and ✕
    Given a full-screen dialog "Edit Exercise"
    Then the dialog "Edit Exercise" shows no subtitle
    And the dialog shows the button "Close" at the top left

  @nominal @component
  Scenario: In a step, ← takes the place of ✕
    Given a full-screen dialog "Chest" with a back "Back to Muscle Groups"
    Then the dialog shows the button "Back to Muscle Groups" at the top left
    And the dialog shows no button "Close"

  @nominal @component
  Scenario: In a step, a tap on ← goes back one step and does not close the dialog
    Given a full-screen dialog "Chest" with a back "Back to Muscle Groups"
    When the Owner taps "Back to Muscle Groups"
    Then the dialog went back one step
    And the dialog "Chest" is still open

  @nominal @component
  Scenario: In a step, Esc goes back one step and does not close the dialog
    Given a full-screen dialog "Chest" with a back "Back to Muscle Groups"
    When the Owner presses Esc
    Then the dialog went back one step
    And the dialog "Chest" is still open

  @violation @component
  Scenario: Esc gives the focus back to the pressed button in a browser that does not focus a pressed button
    Given a browser that does not focus a button on a press, as Safari
    And the Owner opened a full-screen dialog with a tap on "New Program"
    When the Owner presses Esc
    Then "New Program" has the focus

  @violation @motion @component
  Scenario: A tap while a full-screen dialog still grows from its button does not reach the page behind
    Given a page with a FAB that opens a full-screen dialog "New Program"
    When the Owner taps the FAB, and 100 ms later taps "Close" with a finger
    Then the dialog closes
    And the page behind took no tap
