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

  @nominal @component
  Scenario: The unit follows the number when a stepper changes its digit count
    Given the dialog for "Barbell Bench Press" is open
    When the Owner types "9" in "from"
    And the Owner taps the "More Reps from" stepper
    Then "from" holds "10" with the unit right after it

  @limit @component
  Scenario: Fewer works on a typed number above the lower limit
    Given the dialog for "Barbell Bench Press" is open
    When the Owner types "1" in "Sets"
    And the Owner leaves the field
    And the Owner types "5" in "Sets"
    And the Owner taps the "Fewer Sets" stepper
    Then the "Sets" field holds "4"

  @nominal @component
  Scenario: A stepper tap on a typed number keeps its result after the field loses focus
    Given the dialog for "Barbell Bench Press" is open
    When the Owner types "4" in "Sets"
    And the Owner taps the "Fewer Sets" stepper
    And the Owner leaves the field
    Then the "Sets" field holds "3"
