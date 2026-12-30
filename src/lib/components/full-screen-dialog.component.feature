Feature: The Owner can close a full-screen dialog, or go back one step in it, without touching the page behind

  @nominal @component
  Scenario: A subtitle adds to the title and does not change the name of the dialog
    Given a full-screen dialog "Bench Press" with the subtitle "Chest"
    Then the Owner can read "Chest" in the full-screen dialog "Bench Press"
    And the dialog is named "Bench Press"

  @nominal @component
  Scenario: With no subtitle, the Owner sees only the title and can close the dialog
    Given a full-screen dialog "Edit Exercise"
    Then the dialog "Edit Exercise" shows no subtitle
    And the Owner can close the full-screen dialog "Edit Exercise"

  @nominal @component
  Scenario: In a step, the way back takes the place of the way to close
    Given a full-screen dialog "Chest" with a back "Back to Muscle Groups"
    Then the full-screen dialog offers "Back to Muscle Groups"
    And the dialog shows no button "Close"

  @nominal @component
  Scenario: In a step, the Owner can go back one step without closing the dialog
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
  Scenario: A tap while a full-screen dialog still opens does not reach the page behind
    Given a page with a FAB that opens a full-screen dialog "New Program"
    When the Owner taps the FAB, and 100 ms later taps "Close" with a finger
    Then the dialog closes
    And the page behind took no tap
