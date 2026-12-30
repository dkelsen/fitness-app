Feature: A Lifting Session changed on two Devices merges without losing a Set

  @nominal @sync
  Scenario: Each Device logs a different Set
    Given the Lifting Session "Push" is in progress on both Devices with Set 1 of "Cable Fly" logged
    And the phone logs Set 2 at 20 × 11 offline, and the laptop logs Set 3 at 20 × 10 offline
    When both Devices sync
    Then both Devices show Sets 1, 2 and 3 of "Cable Fly" as logged

  @limit @sync
  Scenario: Both Devices log the same Set
    Given the Lifting Session "Push" is in progress on both Devices with Set 1 of "Cable Fly" logged
    And the phone logs Set 2 at 20 × 11 offline at 10:00:00, and the laptop logs Set 2 at 22.5 × 9 offline at 10:00:05
    When both Devices sync
    Then both Devices show Set 2 of "Cable Fly" once, as "22.5 × 9"

  @limit @sync
  Scenario: Clearing a Set that both Devices logged
    Given both Devices logged Set 2 of "Cable Fly" offline and then synced
    When the phone clears Set 2 and both Devices sync
    Then neither Device shows Set 2 of "Cable Fly" as logged

  @limit @sync
  Scenario: Undo of a skip that both Devices made
    Given both Devices skipped Cycle Day 1 offline, the phone last, and then synced
    When the Owner undoes the skip on the phone and both Devices sync
    Then Cycle Day 1 is next on both Devices

  @limit @sync
  Scenario: Skipped on one Device and done on the other
    Given the phone finishes Cycle Day 1, "Push", offline at 10:00:00
    And the laptop skips Cycle Day 1 offline at 10:00:05
    When both Devices sync
    Then both Devices show Cycle Day 1 as done

  @limit @sync
  Scenario: The Exercise was deleted on the other Device
    Given the phone logs a Set of "Cable Fly", swapped in for today, offline
    And the laptop deletes "Cable Fly", which it knows as unused
    When both Devices sync
    Then both Devices show "Cable Fly" as Archived
    And the phone's Set of "Cable Fly" is still shown
