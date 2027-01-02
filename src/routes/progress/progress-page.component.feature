Feature: The Progress page of an Exercise shows its chart and its days

  @limit @component
  Scenario: Nothing is finished yet
    Given the Owner finished no Lifting Session
    When the Owner opens Progress
    Then the page says "No Lifting Sessions yet"
