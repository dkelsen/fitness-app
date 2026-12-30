Feature: The picker's search stays in reach while the Owner types in it

  @limit @component
  Scenario: The picker's search bar does not hide while its search field has the focus
    Given the picker for "Push" is open at Chest
    And the picker's search field has the focus
    When the Owner scrolls the picker down by 400 px
    Then the picker's search bar shows right under its top bar
