Feature: The Exercises page has the search bar as its top app bar and lists the ways in

  @nominal @component
  Scenario: The Exercises page shows how many Exercises there are and All Exercises, 48 pixels tall
    Given the Owner opens the Exercises page
    Then the page shows how many Exercises there are
    And "All Exercises" is a link at least 48 pixels tall
    And the search bar says "Search Exercises"

  @nominal @component
  Scenario: On the Exercises page the search bar is the top app bar, 24 pixels from the edges
    Given the Owner opens the Exercises page
    Then the search bar is in the top app bar, 56 pixels tall and 24 pixels from the top and the sides
    And the title "Exercises" is there only for screen readers
    And the content starts 24 pixels under the search bar, in line with it
    When the Owner taps the search bar
    Then the search field has the focus, in the place of the hint, with no outline

  @nominal @component
  Scenario: A sub-page has its title in the top app bar and the search bar under it
    Given the Owner opens the All Exercises page
    Then the page title is "All Exercises"
    And the top app bar has no search bar
    And the search bar says "Search Exercises"

  @limit @component
  Scenario Outline: With nothing in it, <page> shows the empty card "<title>" and no how-to text
    Given the Owner opens the <page> page
    Then the page shows the empty card "<title>"
    And the page does not say "<how-to>"

    Examples:
      | page         | title                     | how-to              |
      | Archived     | No Archived Exercises     | hidden when picking |
      | Added by you | No Exercises added by you | Tap +               |

  @limit @component
  Scenario Outline: With nothing in it, <page> offers no search bar
    Given the Owner opens the <page> page
    Then the page shows the empty card "<title>"
    And the page offers no search bar

    Examples:
      | page         | title                     |
      | Archived     | No Archived Exercises     |
      | Added by you | No Exercises added by you |

  @limit @component
  Scenario: With no Exercises on the Device, the Exercises page offers no search bar
    Given the Device holds no Exercises
    And the Owner opens the Exercises page
    Then the page shows how many Exercises there are
    And the page offers no search bar
    And the title "Exercises" is there only for screen readers

  @limit @component
  Scenario: Archived has the search bar but no Add
    Given the Device holds the Archived Exercise "Old Squat"
    And the Owner opens the Archived page
    Then the search bar says "Search Exercises"
    And the page offers no "Add Exercise"

  @nominal @component
  Scenario Outline: A press on "<link>" shows a state layer, and no browser tap highlight or text selection
    Given the Owner opens the Exercises page
    When the Owner holds a press on the "<link>" link
    Then the "<link>" link shows a state layer of its text colour at 10% while it is pressed
    And the "<link>" link shows no browser tap highlight or text selection

    Examples:
      | link          |
      | Chest         |
      | All Exercises |

  @nominal @motion @component
  Scenario: Search grows from the bar on the spatial curve, and changes colour on the effects curve
    Given the Owner opens the Exercises page
    When the Owner taps the search bar
    Then search grows on the spatial curve and changes colour on the effects curve, apart

  @nominal @component
  Scenario Outline: <page> shows its count in the one count style: a muted lead line "n Exercises", as written
    Given the Device holds the Archived Exercise "Count Squat"
    And the Owner opens the <page> page
    Then the page shows its count as a muted lead line that reads "n Exercises"

    Examples:
      | page          |
      | Exercises     |
      | All Exercises |
      | Archived      |

  @nominal @component
  Scenario: "All Exercises" is a link in the text colour of the Muscle Group links, not muted
    Given the Owner opens the Exercises page
    Then the "All Exercises" link has the text colour of the "Chest" link
