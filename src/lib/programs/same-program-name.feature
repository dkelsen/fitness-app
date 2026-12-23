Feature: When two Devices create the same Program name offline, the later one shows "<name> (2)"

  @nominal @sync
  Scenario: The phone and the laptop both create "Push Pull Legs" offline
    Given the phone creates the Program "Push Pull Legs" offline at 10:00:00
    And the laptop creates the Program "Push Pull Legs" offline at 10:00:05
    When both Devices sync
    Then both Devices show the phone's as "Push Pull Legs" and the laptop's as "Push Pull Legs (2)"
    And no change stores the name "Push Pull Legs (2)"

  @nominal @sync
  Scenario: Renaming one removes the "(2)" on both Devices
    Given the phone and the laptop created "Push Pull Legs" offline, so the laptop's shows "Push Pull Legs (2)"
    When the laptop renames "Push Pull Legs (2)" to "PPL 4x"
    And both Devices sync
    Then both Devices show "Push Pull Legs" and "PPL 4x"
