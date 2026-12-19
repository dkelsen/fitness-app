Feature: The search on a list page shows the matches on the page first, then other matches, then Archived ones

  @nominal @domain
  Scenario Outline: The matches are split into this page, elsewhere and Archived, best first in each
    Given the library holds:
      | name         | primary Muscle | Archived |
      | Barbell Curl | biceps         | no       |
      | Cable Curl   | biceps         | no       |
      | Leg Curl     | hamstrings     | no       |
      | Drag Curl    | biceps         | yes      |
      | Bench Press  | chest          | no       |
    When the Owner searches the <page> page for "<typed>"
    Then the page search shows "<here>" here, "<elsewhere>" elsewhere and "<archived>" as Archived

    Examples:
      | page     | typed      | here                               | elsewhere                          | archived  |
      | Arms     | curl       | Barbell Curl, Cable Curl           | Leg Curl                           | Drag Curl |
      | Arms     | cable curl | Cable Curl                         |                                    |           |
      | Archived | curl       | Drag Curl                          | Barbell Curl, Cable Curl, Leg Curl |           |
      | All      | curl       | Barbell Curl, Cable Curl, Leg Curl |                                    | Drag Curl |

  @limit @domain
  Scenario: A search of only spaces on a list page shows nothing
    Given the library holds:
      | name         | primary Muscle |
      | Barbell Curl | biceps         |
    When the Owner searches the Arms page for "  "
    Then the page search shows "" here, "" elsewhere and "" as Archived
