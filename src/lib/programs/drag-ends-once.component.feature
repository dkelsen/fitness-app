Feature: A drag ends once: Back or a cancelled touch puts the row back, and after a drop the pointer moves no row

  @nominal @component
  Scenario Outline: <end> during a drag puts the row back
    Given the Workout Day "Push" holds "Barbell Bench Press", "Cable Fly" and "Plank"
    And the Owner holds "Plank" by its handle above "Barbell Bench Press"
    When <end> comes before the finger lifts
    Then the rows read "Barbell Bench Press", "Cable Fly", "Plank"

    Examples:
      | end                    |
      | Back                   |
      | a cancel of the finger |

  @limit @component
  Scenario: After a drop, the pointer moves no row
    Given the Workout Day "Push" holds "Barbell Bench Press", "Cable Fly" and "Plank"
    And the Owner has dragged "Plank" above "Barbell Bench Press"
    When the Owner moves the pointer to the bottom of the list without pressing
    Then the rows read "Plank", "Barbell Bench Press", "Cable Fly"
