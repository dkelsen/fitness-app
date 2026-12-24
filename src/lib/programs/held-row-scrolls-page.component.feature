Feature: A Prescription row held at an edge of the page scrolls the page that way until the end of the list shows

  @nominal @component
  Scenario: A row held at the bottom edge scrolls the page down
    Given the Workout Day "Push" holds 24 Exercises
    When the Owner holds "Drag Exercise 01" by its handle at the bottom edge of the page
    Then the page scrolls down until the end of the list shows at the bottom edge

  @nominal @component
  Scenario: A row held just under the tabs scrolls the page up
    Given the Workout Day "Push" holds 24 Exercises, scrolled to the end
    When the Owner holds "Drag Exercise 24" by its handle just under the tabs
    Then the page scrolls up until the top of the list shows under the tabs
