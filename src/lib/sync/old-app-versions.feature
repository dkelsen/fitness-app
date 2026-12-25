Feature: A Device on an older app keeps what it can't show, and shows it after an update

  @nominal @sync
  Scenario: An older app keeps a Program it does not know, and shows it after an update
    Given the laptop runs app v2, which knows Exercises and Programs
    And the phone runs app v1, which knows only Exercises
    And the laptop adds the Program "Push Pull Legs"
    When the Devices sync in this order: laptop, phone
    Then the phone can't show Programs: "Unknown record type program"
    And after the phone updates to app v2, it shows the Program "Push Pull Legs" as:
      | name | Push Pull Legs |

  @nominal @sync
  Scenario: A new schema version alone rebuilds the records
    Given the laptop knows Exercises and Programs
    And the phone knows only Exercises
    And the laptop adds the Program "Squat Day"
    When the Devices sync in this order: laptop, phone
    Then after the phone updates to schema version 2, it shows the Program "Squat Day" as:
      | name | Squat Day |

  @nominal @sync
  Scenario: An older app keeps a field it does not know, leaves it out, and shows it after an update
    Given the laptop runs app v2, which knows the name and timed of an Exercise
    And the phone runs app v1, which knows only the name of an Exercise
    And the laptop adds "Plank", timed
    When the Devices sync in this order: laptop, phone
    Then the phone shows "Plank" as:
      | name | Plank |
    And after the phone updates to app v2, it shows "Plank" as:
      | name  | Plank |
      | timed | yes   |

  @nominal @sync
  Scenario: Changes waiting to be sent stay through an update, and are sent after it
    Given the phone runs app v1
    And the phone adds "Written offline"
    When the phone updates to app v2
    Then the phone shows "Written offline" as:
      | name | Written offline |
    And after the Devices sync in this order: phone, laptop, the laptop shows "Written offline" as:
      | name | Written offline |

  @limit @sync
  Scenario: A Device syncs although it gets changes of a record type it does not know
    Given the laptop knows Exercises and Programs
    And the phone knows only Exercises
    And the laptop adds the Program "Push Pull Legs"
    And the laptop adds "Bench Press"
    When the Devices sync in this order: laptop, phone
    Then the phone shows "Bench Press" as:
      | name | Bench Press |

  @nominal @sync
  Scenario: An app without Programs keeps a real Program and shows it after an update
    Given the laptop runs the app with Programs
    And the phone runs the app from before Programs
    And the laptop creates "Push Pull Legs" and adds "Barbell Bench Press" to "Day 1"
    When the Devices sync in this order: laptop, phone
    Then after the phone updates, it shows "Push Pull Legs" with "Day 1" holding "Barbell Bench Press" at 3 × 8–12

  @limit @sync
  Scenario: An app without Programs deletes an Exercise that a Program on the other Device uses
    Given the laptop runs the app with Programs, and the phone runs the app from before Programs
    And the laptop adds "Cable Fly" to "Day 1" and the phone deletes "Cable Fly" offline
    When both Devices sync
    Then after the phone updates, both Devices show "Cable Fly" as Archived, and "Day 1" holds it marked Archived
