Feature: The list is split under the upper-case first letter of each name

  @nominal @component
  Scenario: A screen reader hears "Numbers" for the group of names that start with a number
    Given the Device holds the Exercise "45° Calf Raise"
    When the Owner opens the All Exercises list page
    Then a screen reader hears "Numbers", not "#", for the group of "45° Calf Raise"

  @limit @component
  Scenario: Names whose first letters differ only in an accent are all listed under the plain letter
    Given the Device holds the Exercise "Ab"
    And the Device holds the Exercise "Åb"
    And the Device holds the Exercise "Ac"
    When the Owner opens the All Exercises list page
    Then the group "A" lists "Ab, Åb, Ac"
