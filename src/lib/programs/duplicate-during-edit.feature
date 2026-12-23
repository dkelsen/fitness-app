Feature: A copy made on one Device holds what that Device had, and later edits on another Device change only the original

  @nominal @sync
  Scenario: The phone duplicates while the laptop edits the original
    Given the Program "Push Pull Legs" is on both Devices, and "Push" holds "Barbell Bench Press" at 3 × 8–12
    And the phone duplicates "Push Pull Legs" offline at 10:00:00
    And the laptop saves "Barbell Bench Press" in "Push" as 4 Sets from 6 to 8 offline at 10:00:05
    When both Devices sync
    Then both Devices show "Barbell Bench Press" in "Push Pull Legs" as 4 × 6–8
    And both Devices show "Barbell Bench Press" in "Push Pull Legs (copy)" as 3 × 8–12
