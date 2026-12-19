@shared-server
Feature: A change on one Device shows on every Device after they sync

  @nominal @sync
  Scenario: The laptop shows what the phone added after both sync
    When the phone adds "Bench Press", timed
    And the Devices sync in this order: phone, laptop
    Then both Devices show "Bench Press" as:
      | name  | Bench Press |
      | timed | yes         |

  @limit @sync
  Scenario: Syncing again sends nothing and changes nothing
    Given the phone adds "Row", timed
    And the Devices sync in this order: phone, laptop
    When the Devices sync again in this order: phone, laptop
    Then the phone's requests carried 2, 0 changes
    And the phone's second request asks for the changes after the first answer
    And the second answer to the phone has no changes
    And both Devices show the same Exercises as before

  @nominal @sync
  Scenario: A live list shows a change that a sync brings in
    Given the laptop watches a live list of Exercises, which does not show "Plank"
    When the phone adds "Plank"
    And the Devices sync in this order: phone, laptop
    Then the laptop's live list shows "Plank" as:
      | name | Plank |

  @limit @sync
  Scenario: Ten changes made in the same millisecond are sent in the order they were made
    When the phone adds 10 Exercises named "Squat" in the same millisecond
    And the phone syncs
    Then the phone sent the 10 changes in one request, in the order they were made
    And the ids of the 10 changes all start with the same millisecond

  @nominal @domain
  Scenario: A write shows at once, before any sync, with the latest value of each field
    Given a Device with no connection
    And the ids of "Bench" and "Squat" were made in this order
    When the Device writes, in this order:
      | record         | fields               |
      | Exercise Squat | name: Squat          |
      | Exercise Bench | name: Bench          |
      | Exercise Bench | name: Bench 5x5      |
      | Set Bench      | reps: 5, weight: 100 |
      | Set Bench      | reps: 4              |
    Then the Device shows the Exercises, in this order:
      | record | name      |
      | Bench  | Bench 5x5 |
      | Squat  | Squat     |
    And the Device shows the Sets, in this order:
      | record | reps | weight |
      | Bench  | 4    | 100    |
