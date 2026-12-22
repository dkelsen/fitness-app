Feature: A sheet closes on a swipe down or on its drag handle, and a tall sheet opens at half height

  @nominal @component
  Scenario: A short, slow drag on a sheet lets it spring back
    Given the Owner edits "Sheet Test Row", which has no primary Muscle yet
    And the Owner opened the "Primary Muscle" sheet and it has settled
    When the Owner drags "Primary Muscle" down by 30 pixels and holds it for 150 ms
    Then the "Primary Muscle" sheet springs back and stays open

  @nominal @motion @component
  Scenario: A swipe down on the drag handle closes the sheet, and the dialog under it keeps the Name
    Given the Owner edits "Sheet Test Row", which has no primary Muscle yet
    And the Owner changes the Name to "Sheet Test Row Typed"
    And the Owner opened the "Primary Muscle" sheet and it has settled
    When the Owner drags the drag handle down by 250 pixels and holds it for 150 ms
    Then the "Primary Muscle" sheet is closed
    And the Name is still "Sheet Test Row Typed"

  @nominal @component
  Scenario: The drag handle is a button with clear contrast: Enter on it expands, then closes the sheet
    Given the Owner edits "Sheet Test Row", which has no primary Muscle yet
    And the Owner opened the "Primary Muscle" sheet and it has settled
    And the drag handle is drawn in rgb(139, 143, 152)
    When the Owner presses Enter on the drag handle twice
    Then the "Primary Muscle" sheet is closed
    And the "Edit Exercise" dialog is open

  @limit @component
  Scenario: A tall sheet opens at half height; the handle expands it, then closes it
    Given the Owner edits "Sheet Test Row", which has no primary Muscle yet
    And the Owner opened the "Primary Muscle" sheet and it has settled
    And the "Primary Muscle" sheet is at most half the screen tall
    When the Owner presses "Expand sheet" on the sheet
    Then the "Primary Muscle" sheet grows taller
    And "Close sheet" closes it, and the "Edit Exercise" dialog is open

  @nominal @motion @component
  Scenario: Done closes the sheet with the same 200 ms exit as a swipe: it slides down and its scrim fades
    Given the Owner edits "Sheet Test Row", which has no primary Muscle yet
    And the Owner opened the "Primary Muscle" sheet and it has settled
    When the Owner presses "Done" on the sheet
    Then the "Primary Muscle" sheet slides down and its scrim fades in a 200 ms exit
