Feature: A save adds a change only for a field whose value differs from the stored value

  @nominal @domain
  Scenario Outline: A Prescription edit writes only the changed fields
    Given the Workout Day "Push" holds "Barbell Bench Press" at 3 × 8–12 with no note
    When the Owner <edit>
    Then the edit wrote <count> changes

    Examples:
      | edit                                                                    | count |
      | saves "Barbell Bench Press" as 3 Sets from 8 to 12 with the note "Slow" | 1     |
      | saves "Barbell Bench Press" as 4 Sets from 6 to 12 with no note         | 2     |
      | saves "Barbell Bench Press" as 3 Sets from 8 to 12 with no note         | 0     |

  @nominal @domain
  Scenario Outline: A Program edit and a Workout Day move write only what changed
    Given the Program "Push Pull Legs" with per week 4 and the Workout Days "Push", "Pull", "Legs"
    When the Owner <edit>
    Then the edit wrote <count> changes

    Examples:
      | edit                                                  | count |
      | saves the Program as "PPL" with per week 4            | 1     |
      | saves the Program as "Push Pull Legs" with per week 4 | 0     |
      | moves "Legs" left                                     | 1     |

  @limit @domain
  Scenario: Restoring a deleted Exercise shown as Archived writes only "not deleted"
    Given the Workout Day "Push" holds "Cable Fly", and "Cable Fly" was deleted, so it shows as Archived
    When the Owner restores "Cable Fly"
    Then the restore wrote 1 change, setting "Cable Fly" to not deleted
    And no change was written to its archived field

  @limit @domain
  Scenario: Lists compare by their content
    Given an Exercise with the secondary Muscles "triceps" and "front delts"
    When the Owner saves it with the secondary Muscles "triceps" and "front delts"
    Then the edit wrote 0 changes
