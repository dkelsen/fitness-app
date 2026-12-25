Feature: A sideways swipe on a row acts on it: a full swipe at once, a short swipe opens the action

  @nominal @component
  Scenario: A full swipe runs the row's action at once
    Given a row "Swipe Squat" with the dangerous action "Delete"
    When the Owner swipes the row 70% of its width to the left
    Then the action ran once

  @nominal @component
  Scenario: A short swipe opens the row on its action and runs nothing
    Given a row "Open Squat" with the dangerous action "Delete"
    When the Owner swipes the row 70 px to the left
    Then the row is open on "Delete"
    And the action has not run

  @nominal @component
  Scenario: A tap on an open row closes it and opens nothing
    Given a row "Open Squat" with the dangerous action "Delete", swiped open
    When the Owner taps the row
    Then the row is closed
    And the row's link did not open
    And the action has not run

  @nominal @component
  Scenario: A scroll closes an open row
    Given a row "Open Squat" with the dangerous action "Delete", swiped open
    When the list scrolls
    Then the row is closed

  @nominal @component
  Scenario: A tap on another row closes the open row and opens nothing
    Given a row "Open Squat" with the dangerous action "Delete", swiped open
    And a second row "Next Squat"
    When the Owner taps the second row
    Then the row is closed
    And the second row did not open

  @nominal @component
  Scenario: The removal of another row closes the open row
    Given a row "Open Squat" with the dangerous action "Delete", swiped open
    And a second row "Next Squat"
    When the second row is removed
    Then the row is closed

  @limit @component
  Scenario: Past the full-swipe point the action area fills with the danger colour, and a drag back runs nothing
    Given a row "Arm Squat" with the dangerous action "Delete"
    When the Owner drags the row 70 px, then 75% of its width, then back to 70 px before letting go
    Then the action area was faint at 70 px and "rgb(255, 93, 93)" at 75% of the width
    And the action has not run

  @violation @component
  Scenario: A drag that starts up or down never moves the row
    Given a row "Scroll Squat" with the dangerous action "Delete"
    When the Owner drags the row 40 px to the left and 60 px down
    Then the row never moved
    And the action has not run

  @nominal @component
  Scenario: A full swipe slides the row off before its action removes it
    Given a row "Slide Squat" with the dangerous action "Delete", with motion on
    When the Owner swipes the row 70% of its width to the left
    Then the action ran once
    And the row had slid fully off when the action ran

  @violation @component
  Scenario: A long press on a row is not a tap, so it opens nothing
    Given a row "Hold Squat" with the dangerous action "Delete"
    When the Owner presses the row for 600 ms and lets go
    Then the row's link did not open
    And the action has not run

  @nominal @component
  Scenario: A swipe that opens another row leaves the next tap working
    Given a row "Open Squat" with the dangerous action "Delete", swiped open
    And a second row "Next Squat"
    When the Owner swipes the second row 70 px to the left by touch
    And the Owner taps the second row's action
    Then the second row's action ran once

  @nominal @component
  Scenario: A fast fling past the open action runs it
    Given a row "Fling Squat" with the dangerous action "Delete"
    When the Owner flings the row 120 px to the left
    Then the action ran once
