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

  @nominal @component
  Scenario: Scrolled into the "Hamstrings" Exercises, the "Hamstrings" header stays at the top, under the top app bar
    Given the Owner opens the "legs" Muscle Group page
    When the Owner scrolls down to the middle of the "Hamstrings" Exercises
    Then the "Hamstrings" header sits right under the top app bar
    And the "Hamstrings" header covers the rows that scroll under it

  @nominal @component
  Scenario: When the search bar comes back on a scroll up, the "Hamstrings" header moves down to sit under it
    Given the Owner opens the "legs" Muscle Group page
    And the Owner scrolls down to the middle of the "Hamstrings" Exercises
    When the Owner scrolls up a little
    Then the "Hamstrings" header sits right under the search bar

  @nominal @component
  Scenario: Dragged to the bottom of a long Muscle Group page, the thumb names the Muscle in the header at the top
    Given the Owner opens the "legs" Muscle Group page
    And the Owner scrolls down to the middle of the "Hamstrings" Exercises
    When the Owner drags the fast-scroll thumb to the bottom of its track
    Then the thumb shows the letter of the header under the top app bar
    And the list has scrolled to its end

  @limit @component
  Scenario: While the Owner drags the fast-scroll thumb, a long Muscle name fits inside the bubble
    Given the Owner opens the "legs" Muscle Group page
    And the Owner scrolls down to the middle of the "Hamstrings" Exercises
    When the Owner drags the fast-scroll thumb to the bottom of its track
    Then while the Owner drags, the bubble is 56 px tall and its text fits inside it

  @nominal @component
  Scenario: The header of a Muscle has an accent name and a muted count
    Given the Owner opens the "shoulders" Muscle Group page
    Then the header of "Side delts" has an accent name and a muted count
