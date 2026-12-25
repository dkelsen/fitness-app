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

  @nominal @component
  Scenario: A plain click on a row that opens in place opens it in place
    Given a row for "Pec Deck" that opens in place
    When the Owner clicks the row
    Then the row opened in place

  @nominal @component
  Scenario Outline: A click with <key> held on a row keeps the normal link behaviour
    Given a row for "Pec Deck" that opens in place
    When the Owner clicks the row with <key> held
    Then the row did not open in place, and the link follows as normal

    Examples:
      | key   |
      | Ctrl  |
      | Meta  |
      | Shift |
      | Alt   |

  @nominal @component
  Scenario: A press on a row shows a state layer, and no browser tap highlight or text selection
    Given a row for "Press Row", primary Muscle "chest", logged as weight × reps
    When the Owner holds a press on the row
    Then the row shows a state layer of its text colour at 10% while it is pressed
    And the row shows no browser tap highlight or text selection

  @nominal @component
  Scenario: The swipe action uses the outline icon, as the item page does
    Given a row for "Icon Curl", primary Muscle "biceps", logged as weight × reps
    Then the row's swipe action icon is an outline
