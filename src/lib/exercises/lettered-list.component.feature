Feature: The list is split under the upper-case first letter of each name

  @nominal @component
  Scenario: A screen reader hears "Numbers" for the group of names that start with a number
    Given the Device holds the Exercise "45° Calf Raise"
    When the Owner opens the All Exercises list page
    Then a screen reader hears "Numbers", not "#", for the group of "45° Calf Raise"
