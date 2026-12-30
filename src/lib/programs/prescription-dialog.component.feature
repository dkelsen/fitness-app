Feature: The Prescription dialog shows the Exercise and its Muscle, and for a Timed Exercise "· Seconds held"

  @nominal @component
  Scenario Outline: The Owner sees which Exercise and Muscle a Prescription is for
    Given the Workout Day "Push" holds <Exercise>
    When the Owner opens the Prescription of <Exercise>
    Then the Owner sees it is for <Exercise>, with <subtitle>

    Examples:
      | Exercise              | subtitle              |
      | "Barbell Bench Press" | "Chest"               |
      | "Plank"               | "Core · Seconds held" |

  @violation @component
  Scenario: A Prescription's mistakes show when the Owner saves, not while typing
    Given the Owner is prescribing "Barbell Bench Press", with 12 as the "from" number and 8 as the "to" number, and no mistake shown yet
    When the Owner saves the Prescription
    Then the "to" number is refused: "To can't be lower than From (12)."

  @limit @component
  Scenario Outline: A Prescription number takes at most 3 digits
    Given the Owner is prescribing "Barbell Bench Press"
    When the Owner types "1234" as the <field> number
    Then the <field> number is "123"

    Examples:
      | field  |
      | "Sets" |
      | "from" |
      | "to"   |

  @nominal @component
  Scenario: The Owner can step a typed From up by one
    Given the Owner is prescribing "Barbell Bench Press"
    When the Owner types "9" as the "from" number
    And the Owner raises From by one step
    Then the "from" number is "10"

  @limit @component
  Scenario: A typed number above the lower limit can be stepped down
    Given the Owner is prescribing "Barbell Bench Press"
    When the Owner types "1" as the "Sets" number
    And the Owner moves on from that number
    And the Owner types "5" as the "Sets" number
    And the Owner lowers Sets by one step
    Then the "Sets" number is "4"

  @nominal @component
  Scenario: A step down from a typed number stays when the Owner moves on
    Given the Owner is prescribing "Barbell Bench Press"
    When the Owner types "4" as the "Sets" number
    And the Owner lowers Sets by one step
    And the Owner moves on from that number
    Then the "Sets" number is "3"
