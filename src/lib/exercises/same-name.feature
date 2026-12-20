Feature: The same name shows "Name (2)" on the later Exercise

  @nominal @domain
  Scenario: Each later Exercise with the same name gets the next number
    Given an empty library
    When "Plank", "plank", "Plank" and "Side Plank" are added in this order
    Then the list shows, in this order:
      | Exercise | shown as   | stored as |
      | first    | Plank      |           |
      | second   | plank (2)  | plank     |
      | third    | Plank (3)  | Plank     |
      | fourth   | Side Plank |           |
    And the stored names are still "Plank", "plank", "Plank" and "Side Plank"

  @limit @domain
  Scenario: The number goes by when the name was set, not by when the Exercise was added
    Given a first "Plank" and then a second "Plank" are added
    When the first is renamed to "Side Plank" and back to "Plank"
    And the second is changed to not timed
    Then the list shows, in this order:
      | Exercise | shown as  | stored as |
      | second   | Plank     |           |
      | first    | Plank (2) | Plank     |

  @nominal @domain
  Scenario: The number is only shown, never stored
    Given two Exercises are added as "Plank"
    When the records are read with the same-name rule and without it
    Then with the rule they read "Plank (2)" and "Plank"
    And without the rule they read "Plank" and "Plank"

  @nominal @domain
  Scenario: Renaming one of two "Plank" removes the "(2)"
    Given two Exercises are added as "Plank"
    When the Owner renames "Plank" to "RKC Plank"
    Then the rename is saved
    And the list shows, in this order:
      | Exercise | shown as  | stored as |
      | second   | Plank     |           |
      | first    | RKC Plank |           |

  @limit @domain
  Scenario: Archived Exercises count, hidden deleted ones don't
    Given four Exercises are added as "Plank": an unused first, an Archived second, a used third and a fourth
    When the third and the first are deleted
    Then the list shows, in this order:
      | Exercise | shown as  | stored as | Archived |
      | second   | Plank     |           | yes      |
      | third    | Plank (2) | Plank     | yes      |
      | fourth   | Plank (3) | Plank     | no       |

  @limit @domain
  Scenario: Exercises with no name stay as they are
    Given an empty library
    When two Exercises are added with no name
    Then the list shows two empty names with no stored name

  @nominal @domain
  Scenario: Editing "Plank (2)" starts from its stored name, which is taken
    Given "Plank" and a second "Plank" with the secondary Muscle "obliques"
    When the Owner opens "Plank (2)" to edit it
    Then the second is shown as "Plank (2)", stored as "Plank"
    And the edit starts from "Plank", primary Muscle "abs", secondary Muscle "obliques", timed
    And the name "Plank" is taken

  @violation @domain
  Scenario: Saving "Plank (2)" with its stored name is refused
    Given "Plank" and a second "Plank" with the secondary Muscle "obliques"
    When the Owner saves "Plank (2)" as not timed and keeps the name "Plank"
    Then the save is refused because the name is taken
    And the second is still "Plank (2)" and timed

  @nominal @domain
  Scenario: Renaming "Plank (2)" to a free name saves it
    Given "Plank" and a second "Plank" with the secondary Muscle "obliques"
    When the Owner renames "Plank (2)" to "Weighted Plank"
    Then the name "Weighted Plank" is free
    And the rename is saved
    And the second is "Weighted Plank" with the secondary Muscle "obliques"
    And the first is "Plank" with no stored name

  @violation @domain
  Scenario Outline: Adding the shown name "Plank (2)" is refused in any case and with extra spaces
    Given two Exercises are added as "Plank"
    When the Owner adds <name>
    Then the add is refused because the name is taken
    And "plank (2)" names the second Exercise

    Examples:
      | name             |
      | "Plank (2)"      |
      | "  plank   (2) " |

  @violation @domain
  Scenario: Renaming another Exercise to the shown name "Plank (2)" is refused
    Given two Exercises are added as "Plank"
    When the Owner renames "Plank" to "Plank (2)"
    Then the rename is refused because the name is taken

  @violation @domain
  Scenario: Saving "Plank (2)" under its shown name is refused
    Given two Exercises are added as "Plank"
    When the Owner saves "Plank (2)" with the name "Plank (2)"
    Then the name "Plank (2)" is taken by "Plank (2)" itself
    And the save is refused because the name is taken
    And the second is still shown as "Plank (2)", stored as "Plank"

  @limit @domain
  Scenario: The plain "Plank" clashes only with the other "Plank"
    Given two Exercises are added as "Plank"
    When the Owner opens "Plank" to edit it
    Then the name "Plank" clashes with the second
    And the name "Side Plank" clashes with nothing

  @nominal @domain
  Scenario: Search finds "Plank (2)" by its shown name
    Given two Exercises are added as "Plank"
    When the Owner searches for "Plank (2)"
    Then the search finds "Plank (2)"

  @nominal @sync
  Scenario: Two Devices add "Plank" offline
    Given the laptop adds "Plank" offline at 10:00:05
    And the phone adds "Plank" offline at 10:00:00
    When both Devices sync
    Then both Devices show the phone's as "Plank" and the laptop's as "Plank (2)"

  @nominal @sync
  Scenario: Renaming one removes the "(2)" on both Devices
    Given the phone added "Plank" offline at 10:00:00 and the laptop at 10:00:05, so the laptop shows "Plank (2)"
    When the laptop renames "Plank (2)" to "Weighted Plank"
    And both Devices sync
    Then the rename is saved
    And both Devices show the phone's as "Plank" and the laptop's as "Weighted Plank"
