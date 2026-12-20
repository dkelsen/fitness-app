Feature: Each Exercise has one item action, which acts at once and can be undone

  @nominal @component
  Scenario: The ⋮ menu of a row holds the one item action, with the focus on it
    Given a row for an Exercise "Menu Squat" that nothing uses
    When the Owner opens the ⋮ menu of the row
    Then the menu holds only "Delete"
    And "Delete" in the menu has the focus

  @limit @component
  Scenario: The ⋮ menu of a row at rest is not clipped by the row
    Given a row for an Exercise "Clip Squat" that nothing uses
    When the Owner opens the ⋮ menu of the row
    Then "Delete" in the menu shows below the row, in full
