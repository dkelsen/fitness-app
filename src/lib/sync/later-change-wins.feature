@shared-server
Feature: When two Devices change the same field, the later change wins on both

  @nominal @sync
  Scenario: The laptop's change, made 5 seconds later, wins on both Devices
    Given the clocks read:
      | phone  | 10:00:00 |
      | laptop | 10:00:05 |
    When the laptop names "Bench" "Bench Press, 5 s later"
    And the phone names "Bench" "Bench Press, from the phone"
    And the Devices sync in this order: laptop, phone, laptop
    Then both Devices show "Bench" named "Bench Press, 5 s later"

  @nominal @sync
  Scenario: Changes to different fields are both kept
    Given the phone has "Bench Press", not timed, synced to the laptop
    When the phone names "Bench Press" "Paused Bench Press"
    And the laptop marks "Bench Press" as timed
    And the Devices sync in this order: phone, laptop, phone
    Then both Devices show "Bench Press" as:
      | name  | Paused Bench Press |
      | timed | yes                |

  @limit @sync
  Scenario: A later write wins over a change from a Device whose clock is years ahead
    Given the clocks read:
      | laptop | 2033-05-18 |
      | phone  | 2027-01-15 |
    And the laptop has "Bench Press", not timed, synced to the phone
    When the phone names "Bench Press" "Bench, after it saw the laptop"
    And the Devices sync in this order: phone, laptop
    Then both Devices show "Bench Press" named "Bench, after it saw the laptop"

  @limit @sync
  Scenario: A sync that brings only older changes does not move the clock back
    Given the clocks read:
      | laptop | 2033-05-18 |
      | phone  | 2027-01-15 |
      | tablet | 2023-11-14 |
    And the laptop has "Bench Press", not timed, synced to the phone
    And the tablet adds "Plank"
    And the Devices sync in this order: tablet, phone
    When the phone names "Bench Press" "Bench, written last"
    And the Devices sync in this order: phone, laptop
    Then the laptop shows "Bench Press" named "Bench, written last"

  @limit @sync
  Scenario: Every later change wins once a Device has seen a clock years ahead
    Given the clocks read:
      | laptop | 2036-07-18 |
      | phone  | 2027-01-15 |
    And the laptop has "Bench Press", not timed, synced to the phone
    When the phone names "Bench Press" "first edit", "second edit" and "third edit", one minute apart, and the Devices sync in this order after each: phone, laptop
    Then after each sync both Devices showed that name

  @limit @sync
  Scenario: A change is taken whatever its clock, even one that says 1970
    Given the clocks read:
      | phone | 1970-01-01 |
    When the phone adds "Plank, from a phone whose clock says 1970"
    And the Devices sync in this order: phone, laptop
    Then the laptop shows "Plank, from a phone whose clock says 1970" as:
      | name | Plank, from a phone whose clock says 1970 |

  @limit @domain
  Scenario: The later of two writes in the same millisecond wins, also after the app opens again
    Given a Device with no connection whose clock stands still at 2027-01-15
    And the Device names "Bench" "first" and then "second", and shows "second"
    When the app opens again on the Device and it names "Bench" "third"
    Then the Device shows the Exercises, in this order:
      | record | name  |
      | Bench  | third |

  @limit @domain
  Scenario: Each later write wins while the clock jumps ahead, goes back and stands still
    Given a Device with no connection
    When the Device names "Bench" at these clock times, and reads it after each:
      | clock                    | name   |
      | 2027-01-15T08:00:00.000Z | edit 0 |
      | 2030-03-17T17:46:40.000Z | edit 1 |
      | 2027-01-15T08:00:00.000Z | edit 2 |
      | 2027-01-15T08:00:00.000Z | edit 3 |
      | 1970-01-01T00:00:00.000Z | edit 4 |
      | 2030-03-17T17:46:40.000Z | edit 5 |
      | 2030-03-17T17:46:40.001Z | edit 6 |
    Then after each write the Device showed only "Bench" with that name
