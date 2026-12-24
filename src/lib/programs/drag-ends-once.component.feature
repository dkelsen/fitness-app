Feature: A drag ends once: Back or a cancelled touch puts the row back, and after a drop the pointer moves no row

  @nominal @component
  Scenario: Back during a drag keeps the old order
    Given the Workout Day "Push" holds "Barbell Bench Press", "Cable Fly" and "Plank"
    And the Owner came to "Push" from the Programs page
    And the Owner holds "Plank" by its handle above "Barbell Bench Press"
    When the Owner goes Back before the finger lifts
    Then "Push" keeps "Barbell Bench Press", "Cable Fly", "Plank" in that order

  @nominal @component
  Scenario: A cancelled touch during a drag puts the row back
    Given the Workout Day "Push" holds "Barbell Bench Press", "Cable Fly" and "Plank"
    And the Owner holds "Plank" by touch above "Barbell Bench Press"
    When the browser cancels the touch
    Then the rows read "Barbell Bench Press", "Cable Fly", "Plank"

  @limit @component
  Scenario: After a drop, the pointer moves no row
    Given the Workout Day "Push" holds "Barbell Bench Press", "Cable Fly" and "Plank"
    And the Owner has dragged "Plank" above "Barbell Bench Press"
    When the Owner moves the pointer to the bottom of the list without pressing
    Then the rows read "Plank", "Barbell Bench Press", "Cable Fly"

  @limit @component
  Scenario: A click after a drop moves no row
    Given the Workout Day "Push" holds "Barbell Bench Press", "Cable Fly" and "Plank"
    And the Owner has dragged "Plank" above "Barbell Bench Press"
    When the Owner clicks off the rows
    Then the rows read "Plank", "Barbell Bench Press", "Cable Fly"

  @limit @component
  Scenario: Back after a drop moves no row
    Given the Workout Day "Push" holds "Barbell Bench Press", "Cable Fly" and "Plank"
    And the Owner came to "Push" from the Programs page
    And the Owner has dragged "Plank" above "Barbell Bench Press"
    When the Owner goes back
    Then "Push" keeps "Plank", "Barbell Bench Press", "Cable Fly" in that order
