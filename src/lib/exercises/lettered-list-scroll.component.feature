Feature: A long lettered Exercise list keeps its letter in view and has a fast-scroll thumb

  @nominal @component
  Scenario: Scrolled into the "B" Exercises, the "B" header stays at the top, under the top app bar
    Given the Owner is on the All Exercises list page
    When the Owner scrolls down to the middle of the "B" Exercises
    Then the "B" header sits right under the top app bar
    And the "B" header covers the rows that scroll under it

  @nominal @component
  Scenario: When the search bar comes back on a scroll up, the "B" header moves down to sit under it
    Given the Owner is on the All Exercises list page
    And the Owner scrolls down to the middle of the "B" Exercises
    When the Owner scrolls up a little
    Then the "B" header sits right under the search bar
    And the search bar is drawn over the rows and the header, not under them
