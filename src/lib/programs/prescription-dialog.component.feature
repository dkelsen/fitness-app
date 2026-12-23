Feature: The Prescription dialog shows the Exercise and its Muscle, and for a Timed Exercise "· Seconds held"

  @nominal @component
  Scenario Outline: The title and subtitle
    Given the Workout Day "Push" holds <Exercise>
    When the Owner opens <Exercise>
    Then the dialog title is <Exercise> and its subtitle is <subtitle>

    Examples:
      | Exercise              | subtitle              |
      | "Barbell Bench Press" | "Chest"               |
      | "Plank"               | "Core · Seconds held" |

  @violation @component
  Scenario: Errors show on Save, not while typing
    Given the dialog for "Barbell Bench Press" is open, with 12 typed in "from" and 8 in "to", and no error shown
    When the Owner taps Save
    Then "to" shows "To can't be lower than From (12)."

  @limit @component
  Scenario Outline: A number field takes at most 3 digits
    Given the dialog for "Barbell Bench Press" is open
    When the Owner types "1234" in <field>
    Then the <field> field holds "123"

    Examples:
      | field  |
      | "Sets" |
      | "from" |
      | "to"   |
