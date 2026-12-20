Feature: A row shows the Exercise's name and its primary Muscle, and not how it is logged

  @nominal @component
  Scenario Outline: A row shows "<muscle>" under "<name>", and no tag for how it is logged: <logged as>
    Given a row for "<name>", primary Muscle "<key>", logged as <logged as>
    Then the row shows "<name>" and then "<muscle>"
    And the row says nothing about how the Exercise is logged

    Examples:
      | name       | key    | muscle | logged as     |
      | Plank Hold | abs    | Abs    | seconds held  |
      | Hip Thrust | glutes | Glutes | weight × reps |
