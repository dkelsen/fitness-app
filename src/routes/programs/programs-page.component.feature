Feature: The Programs page lists Programs with their facts, creates them from the FAB, and keeps Archived ones on their own page

  @nominal @component
  Scenario: The Owner sees how many Programs there are, and each one's facts
    Given the Programs "Push Pull Legs" (3 Workout Days, 4 per week) and "Upper Lower" (2 Workout Days, 4 per week)
    When the Owner opens Programs
    Then the list of Programs says "2 Programs"
    And the Programs say "3 Workout Days · 4 per week" and "2 Workout Days · 4 per week"

  @nominal @component
  Scenario: A new Program opens on its first Workout Day
    Given no Programs
    When the Owner creates the Program "Push Pull Legs", 4 a week
    Then "Push Pull Legs" opens on the Workout Day "Day 1"

  @limit @component
  Scenario: Archived Programs are counted and listed apart
    Given the Programs "Push Pull Legs" and the Archived "Old Split"
    When the Owner opens Programs
    Then the list of Programs says "1 Program", with "Archived 1" apart
    And the Archived Programs are "Old Split", which can be duplicated or restored

  @nominal @component
  Scenario: A swipe removes a Program, with Undo
    Given the Program "Upper Lower" with nothing logged
    When the Owner swipes "Upper Lower"
    Then the Owner is told "Upper Lower deleted" and can undo it

  @limit @component
  Scenario: A Program with a running Cycle says so in the list
    Given the Program "Push Pull Legs" (3 Workout Days, 4 per week) with a Cycle running
    When the Owner opens Programs
    Then the list of Programs says "Cycle running · 3 Workout Days · 4 per week"

  @violation @component
  Scenario: A new Program's mistakes show when the Owner saves
    Given the Owner is creating a Program and has entered nothing
    When the Owner asks for 9 a week and saves
    Then the name is refused with "Enter a name." and the days a week with "Enter 1 to 7 Workout Days."
    And the Owner is still creating the Program

  @nominal @component
  Scenario: A duplicated Program comes right after the original
    Given the Programs "Push Pull Legs" and "Upper Lower" on the Programs page
    When the Owner duplicates "Push Pull Legs"
    Then the Programs come in this order: "Push Pull Legs", "Push Pull Legs (copy)", "Upper Lower"
