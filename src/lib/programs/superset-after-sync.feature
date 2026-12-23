Feature: Reorders and Superset changes from two Devices merge, and the labels follow the merged order

  @nominal @sync
  Scenario: Both Devices reorder the same Workout Day
    Given the Workout Day "Push" holds "Barbell Bench Press", "Cable Fly" and "Plank" on both Devices
    And the phone drops "Plank" first offline at 10:00:00
    And the laptop drops "Barbell Bench Press" last offline at 10:00:05
    When both Devices sync
    Then both Devices show "Push" as "Plank", "Cable Fly", "Barbell Bench Press"

  @nominal @sync
  Scenario: Both Devices join different Supersets
    Given the Workout Day "Legs" holds "Squat", "Leg Curl", "Calf Raise" and "Plank" on both Devices, none in a Superset
    And the phone joins "Squat" with "Leg Curl" offline at 10:00:00
    And the laptop joins "Calf Raise" with "Plank" offline at 10:00:05
    When both Devices sync
    Then both Devices show "Legs" with the labels "A1", "A2", "B1", "B2"

  @limit @sync
  Scenario: A join on one Device and a drop on the other leave the Superset's rows apart
    Given the Workout Day "Upper" holds "Cable Fly", "Lat Pulldown" and "Plank" on both Devices, none in a Superset
    And the phone joins "Cable Fly" with "Lat Pulldown" offline at 10:00:00
    And the laptop drops "Plank" between "Cable Fly" and "Lat Pulldown" offline at 10:00:05
    When both Devices sync
    Then both Devices show "Upper" as "A Cable Fly", "B Plank", "C Lat Pulldown"
