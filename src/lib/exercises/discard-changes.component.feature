Feature: Closing a changed sheet asks "Discard changes?" first

  @nominal @motion @component
  Scenario: ✕ with no changes closes the edit sheet at once
    Given the Owner is on the page of "Leg Curl", primary Muscle "hamstrings", with the edit sheet open
    When the Owner taps ✕ on the edit sheet
    Then the "Edit Exercise" sheet is closed
    And nothing asks "Discard changes?"

  @violation @component
  Scenario: ✕ with changes asks "Discard changes?"
    Given the Owner is on the page of "Leg Press", primary Muscle "quads", with the edit sheet open
    And the Owner changed the name to "Leg Press Wide"
    When the Owner taps ✕ on the edit sheet
    Then "Discard changes?" asks
    And the "Edit Exercise" sheet is open

  @nominal @component
  Scenario: Keep editing keeps the changes
    Given the Owner is on the page of "Leg Press", primary Muscle "quads", with the edit sheet open
    And the Owner changed the name to "Leg Press Wide" and tapped ✕
    When the Owner taps "Keep editing" in the "Discard changes?" dialog
    Then nothing asks "Discard changes?"
    And the Name field holds "Leg Press Wide"

  @nominal @component
  Scenario: Discard drops the changes
    Given the Owner is on the page of "Leg Press", primary Muscle "quads", with the edit sheet open
    And the Owner changed the name to "Leg Press Wide" and tapped ✕
    When the Owner taps "Discard" in the "Discard changes?" dialog
    Then the "Edit Exercise" sheet is closed
    And the Exercise page is titled "Leg Press"

  @nominal @motion @component
  Scenario: "Discard changes?" grows open on the spatial curve, over a scrim that fades on the effects curve
    Given the Owner is on the page of "Leg Raise", primary Muscle "abs", with the edit sheet open
    And the Owner changed the name to "Leg Raise Hanging" and tapped ✕
    Then the "Discard changes?" dialog grows open in 500ms on the spatial curve
    And its scrim fades in 200ms on the effects curve

  @nominal @motion @component
  Scenario: "Discard changes?" and its scrim leave with a 200 ms exit
    Given the Owner is on the page of "Leg Kick", primary Muscle "quads", with the edit sheet open and settled
    And the Owner changed the name to "Leg Kick Low" and tapped ✕
    When the Owner taps "Keep editing" in the "Discard changes?" dialog
    Then the "Discard changes?" dialog and its scrim leave with a 200 ms exit

  @violation @motion @component
  Scenario: Back with changes asks "Discard changes?" over the edit sheet, which does not slide in again
    Given the Owner is on the page of "Leg Extension", primary Muscle "quads", with the edit sheet open and settled
    And the Owner changed the name to "Leg Extension Single"
    When the Owner goes Back
    Then "Discard changes?" asks
    And the "Edit Exercise" sheet is open and did not slide in again

  @nominal @motion @component
  Scenario: Back with no changes closes the edit sheet with a 200 ms exit
    Given the Owner is on the page of "Leg Curl", primary Muscle "hamstrings", with the edit sheet open and settled
    When the Owner goes Back
    Then the "Edit Exercise" sheet leaves with a 200 ms exit

  @nominal @motion @component
  Scenario: Discard closes the edit sheet with a 200 ms exit
    Given the Owner is on the page of "Leg Press", primary Muscle "quads", with the edit sheet open and settled
    And the Owner changed the name to "Leg Press Wide" and tapped ✕
    When the Owner taps "Discard" in the "Discard changes?" dialog
    Then the "Edit Exercise" sheet leaves with a 200 ms exit

  @nominal @component
  Scenario: In "Discard changes?", Keep editing stays accent green and Discard is danger red
    Given the Owner is on the page of "Leg Extension", primary Muscle "quads", with the edit sheet open
    And the Owner changed the name to "Leg Extension Slow" and tapped ✕
    Then "Keep editing" in the "Discard changes?" dialog is accent and "Discard" is danger
