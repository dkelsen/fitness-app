@shared-server
Feature: When one Device adds to a list and another reorders it, both changes are kept

  @nominal @sync
  Scenario: The phone adds to a list while the laptop reorders it, offline
    Given the phone has the list "A, B, C" synced to the laptop
    When the phone puts "D" between "A" and "B", and "E" after "C"
    And the laptop moves "C" to the top, and puts "F" between "C" and "A"
    And the Devices sync in this order: phone, laptop, phone
    Then both Devices show the list "C, F, A, D, B, E"
