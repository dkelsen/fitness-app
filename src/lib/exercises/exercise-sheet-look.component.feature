Feature: The Exercise sheet shows each value and choice clearly, not by a faint colour or by colour only

  @nominal @component
  Scenario: "None" for the secondary Muscles has text contrast
    Given the Owner edits "Look Pulldown" next to "Look Row"
    Then the secondary Muscles show "None" with a contrast of at least 4.5:1

  @nominal @component
  Scenario: The Logged as choice shows by a check mark, not by colour only
    Given the Owner edits "Look Pulldown" next to "Look Row"
    Then "Weight × reps" is pressed, with a check mark that "Seconds held" has not
    When the Owner taps "Seconds held" in Logged as
    Then "Seconds held" is pressed, with a check mark that "Weight × reps" has not

  @nominal @component
  Scenario: The secondary Muscles are separated as on the Exercise page
    Given the Owner edits "Look Pulldown" with the secondary Muscles "lats" and "lower-back"
    Then the secondary Muscles show "Lats · Lower back ›"

  @nominal @component
  Scenario: A long secondary Muscles value keeps the › beside the text
    Given the Owner edits "Look Pulldown" with the secondary Muscles "chest, upper-chest, lats, upper-back, traps", in one list
    Then the › of the secondary Muscles sits beside the text, not on a line of its own

  @nominal @component
  Scenario: Each Logged as button has a boundary that can be seen on the sheet
    Given the Owner edits "Look Pulldown" next to "Look Row"
    Then "Weight × reps" and "Seconds held" in Logged as each have a boundary with a contrast of at least 3:1

  @nominal @component
  Scenario: The Name placeholder has text contrast
    Given the Owner opens the form to add an Exercise
    Then the Name placeholder "e.g. Belt Squat" has a contrast of at least 4.5:1

  @nominal @component
  Scenario: The Name field has an outline that can be seen on the sheet
    Given the Owner opens the form to add an Exercise
    Then the Name field has a boundary with a contrast of at least 3:1

  @violation @component
  Scenario: An invalid Name field shows its focus with a 2 px danger border
    Given the Owner opens the form to add an Exercise
    When the Owner saves with no name
    Then the Name field has the focus, with a 2 px "rgb(255, 93, 93)" border
    When the focus leaves the Name field
    Then the Name field has a 1 px "rgb(255, 93, 93)" border

  @nominal @component
  Scenario: "Pick one" for the primary Muscle is a muted placeholder, like "None", not an accent
    Given the Owner opens the form to add an Exercise
    Then the primary Muscle shows "Pick one ›" in the same colour as "None ›" for the secondary Muscles

  @violation @component
  Scenario: The primary Muscle error sits close under its row, with the row's normal space above the divider
    Given the Owner opens the form to add an Exercise
    When the Owner saves with no name
    Then the error "Pick a primary Muscle." is at most 8 px under the primary Muscle row
    And the space from that error to the next divider is the normal bottom padding of a row
