Feature: The Exercises page offers search and the ways into the Exercises

  @nominal @component
  Scenario: The Exercises page offers all Exercises, their number and search
    Given the Owner opens the Exercises page
    Then the page shows how many Exercises there are
    And the Owner can go to "All Exercises"
    And the Owner can search Exercises

  @nominal @component
  Scenario: A screen reader still names the Exercises page
    Given the Owner opens the Exercises page
    Then a screen reader names the page "Exercises"

  @nominal @component
  Scenario: The All Exercises list is named and can be searched
    Given the Owner opens the All Exercises page
    Then the page title is "All Exercises"
    And the Owner can search Exercises

  @limit @component
  Scenario Outline: With nothing in it, <page> says "<title>" and gives no how-to
    Given the Owner opens the <page> page
    Then the Owner is told "<title>"
    And the page does not say "<how-to>"

    Examples:
      | page         | title                     | how-to              |
      | Archived     | No Archived Exercises     | hidden when picking |
      | Added by you | No Exercises added by you | Tap +               |

  @limit @component
  Scenario Outline: With nothing in it, <page> offers no search
    Given the Owner opens the <page> page
    Then the Owner is told "<title>"
    And the Owner is offered no search

    Examples:
      | page         | title                     |
      | Archived     | No Archived Exercises     |
      | Added by you | No Exercises added by you |

  @limit @component
  Scenario: With no Exercises on the Device, the Exercises page offers no search
    Given the Device holds no Exercises
    And the Owner opens the Exercises page
    Then the page shows how many Exercises there are
    And the Owner is offered no search

  @limit @component
  Scenario: The Owner can search Archived, but not add to it
    Given the Device holds the Archived Exercise "Old Squat"
    And the Owner opens the Archived page
    Then the Owner can search Exercises
    And the Owner is offered no way to add an Exercise
