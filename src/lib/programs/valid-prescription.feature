Feature: A Prescription has 1 to 10 Sets, and a range from 1 to 100 reps or 1 to 600 seconds, with "to" at least "from"

  @nominal @domain
  Scenario: Saving a Prescription with a Prescription Note
    Given the Workout Day "Push" holds "Barbell Bench Press" at 3 × 8–12
    When the Owner saves "Barbell Bench Press" as 4 Sets from 6 to 8 with the note "Pause on the chest"
    Then the edit is saved
    And the row reads "4 × 6–8 · Pause on the chest"

  @limit @domain
  Scenario: A fixed target of 5 reps reads as "5"
    Given the Workout Day "Push" holds "Barbell Bench Press" at 3 × 8–12
    When the Owner saves "Barbell Bench Press" as 5 Sets from 5 to 5 with no note
    Then the row reads "5 × 5"

  @violation @domain
  Scenario Outline: A value out of range is refused, with the error on its field
    Given the Workout Day "Core" holds <Exercise>
    When the Owner saves <Exercise> as <sets> Sets from <from> to <to>
    Then the save is refused with <field>: <problem>

    Examples:
      | Exercise              | sets | from | to  | field  | problem                                     |
      | "Barbell Bench Press" | 0    | 8    | 12  | "Sets" | "Enter 1 to 10 Sets."                       |
      | "Barbell Bench Press" | 11   | 8    | 12  | "Sets" | "Enter 1 to 10 Sets."                       |
      | "Barbell Bench Press" | 3    | 0    | 12  | "from" | "Enter 1 to 100."                           |
      | "Barbell Bench Press" | 3    | 8    | 101 | "to"   | "Enter 1 to 100."                           |
      | "Barbell Bench Press" | 3    | 12   | 8   | "to"   | "To can't be lower than From (12)."         |
      | "Plank"               | 3    | 30   | 601 | "to"   | "Enter 1 to 600."                           |

  @limit @domain
  Scenario Outline: The edges of each range are allowed
    Given the Workout Day "Core" holds <Exercise>
    When the Owner saves <Exercise> as <sets> Sets from <from> to <to>
    Then the edit is saved

    Examples:
      | Exercise              | sets | from | to  |
      | "Barbell Bench Press" | 1    | 1    | 100 |
      | "Barbell Bench Press" | 10   | 100  | 100 |
      | "Plank"               | 10   | 1    | 600 |
