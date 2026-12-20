Feature: The name filter keeps the Exercises whose name contains the typed text, ignoring case and extra spaces

  @nominal @domain
  Scenario Outline: The name filter keeps the Exercises whose name contains the typed text
    Given the library holds:
      | name                | primary Muscle |
      | Barbell Bench Press  | chest          |
      | Dumbbell Bench Press | chest          |
      | Cable Fly            | chest          |
    When the Owner filters the list by <typed>
    Then the filter keeps <kept>

    Examples:
      | typed            | kept                                        |
      | "bench"          | "Barbell Bench Press, Dumbbell Bench Press" |
      | "  BELL   bench " | "Barbell Bench Press, Dumbbell Bench Press" |
      | "fly"            | "Cable Fly"                                 |
      | "squat"          | ""                                          |
