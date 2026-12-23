Feature: On scroll the picker's top bar and search bar act as on the Exercises pages, and a press lights the whole row

  @nominal @component
  Scenario: The picker's search bar hides on a scroll down and comes back on a scroll up
    Given the picker for "Push" is open at Chest
    When the Owner scrolls the picker down by 400 px
    Then the picker's search bar is out of sight under its top bar
    When the Owner scrolls the picker up by 100 px
    Then the picker's search bar shows right under its top bar, in the scrolled top bar colour

  @nominal @component
  Scenario: The picker's top bar fills with the scrolled top bar colour when its content scrolls
    Given the picker for "Push" is open at Chest
    Then the picker's top bar is not in the scrolled top bar colour
    When the Owner scrolls the picker down by 400 px
    Then the picker's top bar is in the scrolled top bar colour

  @nominal @component
  Scenario: A press on a picker row shows a state layer over the whole row
    Given the picker for "Push" is open at Chest
    When the Owner holds a press on the picker row "Cable Fly"
    Then the picker row "Cable Fly" shows a state layer as wide as the picker

  @limit @component
  Scenario: The picker's search bar does not hide while its search field has the focus
    Given the picker for "Push" is open at Chest
    And the picker's search field has the focus
    When the Owner scrolls the picker down by 400 px
    Then the picker's search bar shows right under its top bar
