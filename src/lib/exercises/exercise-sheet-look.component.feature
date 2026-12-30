Feature: The Owner chooses how an Exercise is logged

  @nominal @component
  Scenario: The Owner changes how an Exercise is logged
    Given the Owner edits "Look Pulldown" next to "Look Row"
    Then the Exercise is logged as "Weight × reps", not "Seconds held"
    When the Owner chooses to log it as "Seconds held"
    Then the Exercise is logged as "Seconds held", not "Weight × reps"
