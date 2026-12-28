Feature: Each top-level page shows its title and only what is built

  @nominal @component
  Scenario Outline: The <page> page has the title "<page>", no Back and no "FitAlly" label
    Given the Owner opens the <page> page
    Then the page title is "<page>"
    And the page has no Back
    And the page shows no "FitAlly" label

    Examples:
      | page      |
      | Home      |
      | Programs  |
      | Exercises |
      | History   |
      | Settings  |

  @nominal @component
  Scenario Outline: The <page> page offers no way to start a Workout Session yet
    Given the Owner opens the <page> page
    Then the page offers no Start, no "+ Cardio" and no "+ Free lift"

    Examples:
      | page      |
      | Home      |
      | Programs  |
      | Exercises |
      | History   |
      | Settings  |

  @limit @component
  Scenario Outline: With nothing in it yet, the <page> page shows the empty card "<title>" and no how-to text
    Given the Owner opens the <page> page
    Then the page shows the empty card "<title>"
    And the page does not say "<how-to>"

    Examples:
      | page     | title                   | how-to                 |
      | Programs | No Programs yet         | A Program is your plan |
      | History  | No Workout Sessions yet | lands here             |

  @limit @component
  Scenario: With no Program yet, Home says "NO PROGRAM YET" and no how-to text
    Given the Owner opens the Home page
    Then the page says "NO PROGRAM YET"
    And the page does not say "Build one in Programs"
    And the page has no link to Programs

  @nominal @component
  Scenario Outline: The <page> page has its title only for screen readers
    Given the Owner opens the <page> page
    Then the title "<page>" is there only for screen readers

    Examples:
      | page     |
      | Home     |
      | Programs |
      | History  |
      | Settings |
