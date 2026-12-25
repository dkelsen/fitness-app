Feature: A pressed FAB shows a state layer over its accent background

  Background:
    Given a FAB "Add Exercise"

  @nominal @component
  Scenario: A press puts a state layer over the accent background, and the icon keeps its colour
    When the Owner holds a press on the FAB
    Then the FAB shows a state layer over its accent background
    And no filter changes the colours of the FAB

  @nominal @component
  Scenario: The state layer goes when the press ends
    Given the Owner holds a press on the FAB
    When the Owner lets go of the FAB
    Then the FAB shows only its accent background
