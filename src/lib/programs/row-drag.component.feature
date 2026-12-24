Feature: A dragged row follows the finger, stays in the list, scrolls the page and ends cleanly

  @nominal @component
  Scenario: The held row stays under the finger, in front of the other rows
    Given the Workout Day "Push" holds "Barbell Bench Press", "Cable Fly" and "Plank"
    When the Owner holds "Plank" by its handle and moves the finger up 30 pixels
    Then "Plank" shows 30 pixels higher for 3 frames, in front of "Cable Fly"

  @nominal @component @motion
  Scenario: A row dragged a second time follows the finger at once
    Given the Workout Day "Push" holds "Barbell Bench Press", "Cable Fly" and "Plank"
    When the Owner drags "Plank" by its handle above "Barbell Bench Press"
    And the Owner holds "Plank" by its handle and moves the finger down 30 pixels
    Then "Plank" shows 30 pixels lower at once, and for 3 frames

  @nominal @component @motion
  Scenario: While the rows slide, a small move back does not swap them back
    Given the Workout Day "Push" holds "Barbell Bench Press", "Cable Fly" and "Plank"
    When the Owner holds "Plank" by its handle just above the middle of "Cable Fly"
    And the Owner moves the finger down 20 pixels while "Cable Fly" slides
    Then the rows still read "Barbell Bench Press", "Plank", "Cable Fly"

  @nominal @component
  Scenario: Dragging a row down past the next row reorders
    Given the Workout Day "Push" holds "Barbell Bench Press", "Cable Fly" and "Plank"
    When the Owner drags "Barbell Bench Press" by its handle below "Cable Fly"
    Then the rows read "Cable Fly", "Barbell Bench Press", "Plank"

  @limit @component
  Scenario: The held row stops at the ends of the list
    Given the Workout Day "Push" holds "Barbell Bench Press", "Cable Fly" and "Plank"
    When the Owner holds "Cable Fly" by its handle and moves the finger far below the list
    Then the bottom of "Cable Fly" shows at the bottom of the list
    When the Owner moves the finger far above the list
    Then the top of "Cable Fly" shows at the top of the list

  @limit @component
  Scenario: A drag that drifts sideways does not swipe the row
    Given the Workout Day "Push" holds "Barbell Bench Press", "Cable Fly" and "Plank"
    When the Owner drags "Plank" by its handle 150 pixels left and 30 pixels up
    Then no row is swiped, no text is selected, and "Push" still holds 3 rows

  @nominal @component
  Scenario: A quick flick that ends before the next frame still moves the row
    Given the Workout Day "Push" holds "Barbell Bench Press", "Cable Fly" and "Plank"
    When the Owner flicks "Plank" above "Barbell Bench Press" within one frame
    Then the rows read "Plank", "Barbell Bench Press", "Cable Fly"

  @nominal @component
  Scenario Outline: <end> during a drag puts the row back
    Given the Workout Day "Push" holds "Barbell Bench Press", "Cable Fly" and "Plank"
    When the Owner holds "Plank" by its handle above "Barbell Bench Press"
    And <end> comes before the finger lifts
    Then the rows read "Barbell Bench Press", "Cable Fly", "Plank"

    Examples:
      | end                    |
      | Back                   |
      | a cancel of the finger |

  @limit @component
  Scenario: After a drop, the pointer and Back move no row
    Given the Workout Day "Push" holds "Barbell Bench Press", "Cable Fly" and "Plank"
    When the Owner drags "Plank" by its handle above "Barbell Bench Press"
    And then the Owner moves the pointer over the list, clicks off the rows and goes Back
    Then the rows read "Plank", "Barbell Bench Press", "Cable Fly"

  @limit @component
  Scenario: A row dropped earlier does not cover a row dragged later
    Given the Workout Day "Push" holds "Barbell Bench Press", "Cable Fly" and "Plank"
    When the Owner drags "Barbell Bench Press" by its handle below "Cable Fly"
    And the Owner holds "Cable Fly" by its handle and moves the finger down 30 pixels
    Then "Cable Fly" shows in front of "Barbell Bench Press"

  @nominal @component
  Scenario: A row held at the page's edges scrolls the page
    Given the Workout Day "Push" holds 24 Exercises
    When the Owner holds the first row by its handle at the bottom edge of the page and keeps the finger still
    Then the page scrolls down until the end of the list shows at the bottom edge
    When the Owner moves the finger to just under the tabs and keeps it still
    Then the page scrolls up until the top of the list shows under the tabs

  @nominal @component @motion
  Scenario: Move down slides the rows to their new places
    Given the Workout Day "Push" holds "Barbell Bench Press", "Cable Fly" and "Plank"
    When the Owner moves "Barbell Bench Press" down from its menu
    Then "Barbell Bench Press" slides down to its new place, not jumps
