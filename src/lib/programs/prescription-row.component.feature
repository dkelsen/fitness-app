Feature: A Prescription row shows its label and plan, drags by its handle, and deletes by swipe left with Undo

  @nominal @component
  Scenario: The row reads its label, name and plan
    Given the Workout Day "Push" holds "Barbell Bench Press" at 4 × 6–8 with the note "Pause on the chest"
    When the Owner opens "Push"
    Then the row reads "A", "Barbell Bench Press" and "4 × 6–8 · Pause on the chest"

  @nominal @component
  Scenario: Dragging the handle reorders
    Given the Workout Day "Push" holds "Barbell Bench Press", "Cable Fly" and "Plank"
    When the Owner drags "Plank" by its handle above "Barbell Bench Press"
    Then the rows read "Plank", "Barbell Bench Press", "Cable Fly"

  @nominal @component @motion
  Scenario: After a drop, the Superset links show at once, in front of the rows
    Given the Workout Day "Push" holds "Barbell Bench Press", "Cable Fly" and "Plank"
    When the Owner drags "Barbell Bench Press" by its handle below "Cable Fly"
    Then for 1 second from the drop, both Superset links show, and no row covers either one

  @nominal @component
  Scenario: A swipe left deletes, with Undo
    Given the Workout Day "Push" holds "Barbell Bench Press" and "Cable Fly"
    When the Owner swipes "Cable Fly" left
    Then the snackbar shows "Cable Fly deleted" with Undo
    And "Push" shows only "Barbell Bench Press"

  @limit @component
  Scenario: The first row's menu has no Move up
    Given the Workout Day "Push" holds "Barbell Bench Press" and "Cable Fly"
    When the Owner opens the menu of "Barbell Bench Press"
    Then it offers Move down and Delete

  @limit @component
  Scenario: A row whose name wraps keeps its label, handle and ⋮ centred
    Given the Workout Day "Push" holds "Barbell Close-Grip Bench Press With A Long Pause Wrap" and "Cable Fly"
    Then the row of "Barbell Close-Grip Bench Press With A Long Pause Wrap" is taller than 72 pixels, with its label, handle and ⋮ centred on it

  @nominal @component
  Scenario: A Superset shows an accent link, muted letters and no bar
    Given the Workout Day "Push" holds "Barbell Bench Press", "Cable Fly" and "Plank"
    When the Owner links "Barbell Bench Press" with "Cable Fly"
    Then the letters "A1" and "A2" are muted, and their rows show no bar
    And the link of "Barbell Bench Press" with "Cable Fly" is accent
