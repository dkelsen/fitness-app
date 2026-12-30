Feature: The same name shows "Name (2)" on the later Exercise

  @violation @component
  Scenario: Save during a name clash saves nothing
    Given the Owner edits "Plank (2)", stored as "Plank" next to another "Plank"
    When the Owner tries to save the Exercise
    Then the edit is refused with "Plank already exists. Choose another name."
    And nothing is saved
    And the Name field has the focus
