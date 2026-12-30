Feature: A snackbar always shows what happened, also for a long name

  @limit @component
  Scenario: A very long name never hides what happened
    Given the snackbar says "deleted" after an Exercise named "Very long Exercise name that goes on and on past two lines of a phone-sized snackbar for sure"
    Then the word "deleted" shows inside the snackbar

  @nominal @component
  Scenario: The snackbar is announced from one live region, which is there before the message
    Given the snackbar says "deleted" after an Exercise named "Live Squat"
    Then the snackbar text is inside exactly one live region
    And that live region stays after the snackbar closes
