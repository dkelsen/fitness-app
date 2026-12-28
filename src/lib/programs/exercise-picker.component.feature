Feature: The picker opens on Muscle Groups, groups each step by Equipment, and adds all ticked Exercises on Save

  @nominal @component
  Scenario: Ticking two Exercises and saving
    Given the Workout Day "Push" holds "Barbell Bench Press"
    When the Owner opens "Add to Push", opens Chest, ticks "Cable Fly" and "Dumbbell Fly" and taps Save
    Then "Push" shows "Barbell Bench Press", "Cable Fly", "Dumbbell Fly"

  @nominal @component
  Scenario: Results are grouped by Equipment, and a chip filters them
    Given the picker for "Push" is open at Chest
    When the Owner taps the chip "Cable"
    Then only the group "Cable" shows, with its count
    And the chip "Cable" is selected

  @violation @component
  Scenario: An Exercise already in the Workout Day is ticked and disabled
    Given the Workout Day "Push" holds "Barbell Bench Press"
    When the Owner opens "Add to Push" at Chest
    Then "Barbell Bench Press" is ticked, can't be changed and reads "Chest · In Push"

  @nominal @component
  Scenario: Back goes up one step, and leaving with ticks asks first
    Given the picker for "Push" is open at Chest with "Cable Fly" ticked
    When the Owner goes Back twice
    Then the first Back shows the Muscle Groups with "Cable Fly" still ticked
    And the second Back asks "Discard changes?"

  @limit @component
  Scenario: The first step shows ✕, and a step shows ←
    Given the picker for "Push" is open, showing ✕ and the title "Add to Push"
    When the Owner opens Chest
    Then the top bar shows ← in place of ✕, and the title "Add to Push"

  @nominal @component
  Scenario: The counts of the Muscle Groups are muted
    Given the picker for "Push" is open, showing ✕ and the title "Add to Push"
    Then the counts of "Chest" and "Legs" in the picker are muted

  @nominal @component
  Scenario: A selected chip has an accent check mark, and the group's name is accent with a muted count
    Given the picker for "Push" is open at Chest
    When the Owner taps the chip "Cable"
    Then the chip "Cable" has an accent check mark
    And the group "Cable" has an accent name and a muted count
