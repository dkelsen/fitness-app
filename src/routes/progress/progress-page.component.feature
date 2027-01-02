Feature: The Progress page of an Exercise shows its chart and its days

  @nominal @component
  Scenario: The Owner reads an older day in the chart by keyboard
    Given the Owner did Back Squat 55 × 8 on 22 December and 57.5 × 9 on 29 December
    And the Owner opened the Progress of Back Squat
    When the Owner moves one day back in the chart by keyboard
    Then the page and the screen reader say "55 × 8" and "Tue 22 December"

  @limit @component
  Scenario: Older days show on request
    Given the Owner did Back Squat on each Tuesday from 24 November to 29 December
    And the Progress of Back Squat shows the 5 days from 29 December back to 1 December
    When the Owner chooses "Show all"
    Then the page also shows 24 November

  @limit @component
  Scenario: Nothing is finished yet
    Given the Owner finished no Lifting Session
    When the Owner opens Progress
    Then the page says "No Lifting Sessions yet"
