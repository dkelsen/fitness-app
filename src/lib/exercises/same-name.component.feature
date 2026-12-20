Feature: The same name shows "Name (2)" on the later Exercise

  @violation @component
  Scenario: Save during a name clash saves nothing
    Given the Owner edits "Plank (2)", stored as "Plank" next to another "Plank"
    When the Owner presses Save
    Then the "Edit Exercise" sheet says "Another Exercise already has this name. Names must be unique."
    And nothing is saved
    And the Name field has the focus
