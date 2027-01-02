Feature: The Progress page of an Exercise shows its chart and its days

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
