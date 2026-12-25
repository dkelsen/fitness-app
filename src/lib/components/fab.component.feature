Feature: A pressed FAB shows a state layer over its accent background

  @nominal @component
  Scenario: A press puts a state layer over the accent background, and the icon keeps its colour
    Given a FAB "Add Exercise"
    When the Owner holds a press on the FAB
    Then the FAB shows a 10% accent-ink state layer over its accent background
    And no filter changes the colours of the FAB
    And the state layer goes when the Owner lets go
