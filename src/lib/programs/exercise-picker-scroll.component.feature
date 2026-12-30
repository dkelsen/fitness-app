Feature: The picker's search stays in reach while the Owner types in it

  @limit @component
  Scenario: The picker's search bar does not hide while its search field has the focus
    Given the picker for "Push" is open at Chest
    And the picker's search field has the focus
    When the Owner scrolls the picker down by 400 px
    Then the Owner can still reach the picker's search

  @nominal @component
  Scenario: A small scroll back up brings search within reach again
    Given the picker for "Push" is open at Chest
    When the Owner scrolls far down the picker and a little way back up
    Then the Owner can still reach the picker's search
