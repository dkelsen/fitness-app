Feature: A Muscle Group page lists its Exercises under their primary Muscle, in Muscle order

  @nominal @component
  Scenario: A Muscle Group page lists an added Exercise under its primary Muscle, without the Muscle on the row
    Given the Owner added "Cable Y Raise" with primary Muscle "side-delts"
    When the Owner opens the "shoulders" Muscle Group page
    Then the page is titled "Shoulders", "Muscle Group"
    And the "Side delts" part counts its Exercises and lists "Cable Y Raise" without "Side delts"

  @nominal @component
  Scenario: A row on a Muscle Group page opens its Exercise
    Given the Owner added "Cable Y Raise" with primary Muscle "side-delts"
    And the Owner opens the "shoulders" Muscle Group page
    When the Owner taps the row "Cable Y Raise"
    Then the app went to the page of "Cable Y Raise"
