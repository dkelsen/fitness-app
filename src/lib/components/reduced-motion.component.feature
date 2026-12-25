Feature: Under reduced motion, parts fade instead of sliding, and nothing plays twice

  @nominal @component
  Scenario: Under reduced motion a row that leaves or comes back fades and does not slide its height
    Given the device asks for reduced motion
    When a row leaves the list
    Then the row only fades

  @violation @component
  Scenario: Under reduced motion the edit sheet under "Discard changes?" does not fade in again
    Given the Owner is on the page of "Leg Swing", primary Muscle "quads", with the edit sheet open and settled
    And the Owner changed the name to "Leg Swing Wide"
    When the Owner goes Back
    Then "Discard changes?" asks
    And the "Edit Exercise" sheet does not play its entry again
