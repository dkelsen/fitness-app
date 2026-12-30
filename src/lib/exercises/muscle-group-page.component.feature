Feature: A Muscle Group page lists its Exercises under their primary Muscle, in Muscle order

  @nominal @component
  Scenario: A Muscle Group lists an added Exercise under its primary Muscle, without repeating the Muscle
    Given the Owner added "Cable Y Raise" with primary Muscle "side-delts"
    When the Owner opens the "shoulders" Muscle Group page
    Then the page is titled "Shoulders", "Muscle Group"
    And the Exercises under "Side delts" are counted and include "Cable Y Raise", which does not repeat "Side delts"

  @nominal @component
  Scenario: The Owner opens an Exercise from its Muscle Group
    Given the Owner added "Cable Y Raise" with primary Muscle "side-delts"
    And the Owner opens the "shoulders" Muscle Group page
    When the Owner chooses "Cable Y Raise" from the Exercises listed
    Then the app went to the page of "Cable Y Raise"

  @nominal @component
  Scenario: Deep in the "Hamstrings" Exercises, the Owner still sees which Muscle they work
    Given the Owner opens the "legs" Muscle Group page
    When the Owner scrolls down to the middle of the "Hamstrings" Exercises
    Then the Owner still sees that these are the "Hamstrings" Exercises

  @nominal @component
  Scenario: Dragged to the bottom of a long Muscle Group page, the thumb names the Muscle in the header at the top
    Given the Owner opens the "legs" Muscle Group page
    And the Owner scrolls down to the middle of the "Hamstrings" Exercises
    When the Owner drags the fast-scroll thumb to the bottom of its track
    Then the thumb shows the letter of the header under the top app bar
    And the list has scrolled to its end
