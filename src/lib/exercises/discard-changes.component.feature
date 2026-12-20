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
