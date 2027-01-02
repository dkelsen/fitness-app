Feature: Each top-level page shows its title and only what is built

  @nominal @component
  Scenario Outline: The <page> page says which page it is, with no way Back
    Given the Owner opens the <page> page
    Then the page title is "<page>"
    And the page has no Back

    Examples:
      | page      |
      | Home      |
      | Programs  |
      | Exercises |
      | Progress  |
      | Settings  |

  @nominal @component
  Scenario Outline: The <page> page offers no way to start a Workout Session yet
    Given the Owner opens the <page> page
    Then the page offers no Start, no "+ Cardio" and no "+ Free lift"

    Examples:
      | page      |
      | Programs  |
      | Exercises |
      | Progress  |
      | Settings  |

  @limit @component
  Scenario Outline: With nothing in it yet, the <page> page says "<title>", with no how-to text
    Given the Owner opens the <page> page
    Then the Owner is told "<title>"
    And the page does not say "<how-to>"

    Examples:
      | page     | title                   | how-to                 |
      | Programs | No Programs yet         | A Program is your plan |
      | Progress | No Lifting Sessions yet | lands here             |
