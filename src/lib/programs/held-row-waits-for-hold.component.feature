Feature: A touch or pen on the drag handle rests for a short hold before it drags; before that, a move scrolls the page

  @nominal @component
  Scenario: A quick swipe up from the handle scrolls the page
    Given the Workout Day "Push" holds 24 Exercises
    When the Owner swipes up quickly from the handle of "Drag Exercise 06"
    Then the page scrolls and the Exercises keep their order

  @nominal @component
  Scenario: A finger that rests on the handle lifts the row before it moves
    Given the Workout Day "Push" holds "Barbell Bench Press", "Cable Fly" and "Plank"
    When the Owner rests a finger on the handle of "Plank"
    Then "Plank" is lifted

  @nominal @component
  Scenario: After the hold, a slow move drags the row and the page stays still
    Given the Workout Day "Push" holds 24 Exercises
    And the Owner rests a finger on the handle of "Drag Exercise 06"
    When the Owner slowly moves that finger up above "Drag Exercise 04"
    Then "Drag Exercise 06" takes the place of "Drag Exercise 04" and the page has not scrolled

  @limit @component
  Scenario: A finger lifted before the hold ends moves nothing
    Given the Workout Day "Push" holds "Barbell Bench Press", "Cable Fly" and "Plank"
    When the Owner taps the handle of "Plank"
    Then no row is lifted, and "Push" keeps "Barbell Bench Press", "Cable Fly", "Plank" in that order

  @limit @component
  Scenario: A pen waits for the same hold as a finger
    Given the Workout Day "Push" holds "Barbell Bench Press", "Cable Fly" and "Plank"
    When the Owner puts a pen on the handle of "Plank"
    Then "Plank" is not lifted at once, and is lifted after the hold

  @limit @component
  Scenario: A mouse lifts the row at once
    Given the Workout Day "Push" holds "Barbell Bench Press", "Cable Fly" and "Plank"
    When the Owner presses the mouse on the handle of "Plank"
    Then "Plank" is lifted without a wait

  @limit @component
  Scenario: A long hold on the handle opens no browser menu
    Given the Workout Day "Push" holds "Barbell Bench Press", "Cable Fly" and "Plank"
    And the Owner rests a finger on the handle of "Plank"
    When the browser asks for its menu on the handle of "Plank"
    Then the browser menu does not open
