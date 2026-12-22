Feature: The Add Exercise button floats at the lower right, above the navigation bar

  @nominal @component
  Scenario: The Add Exercise button sits at the lower right, above the navigation bar
    Given the Owner is on the All Exercises list page
    Then the "Add Exercise" button sits at the lower right, above the navigation bar, 56 px square

  @nominal @component
  Scenario: Pointing at the Add Exercise button shows its tooltip
    Given the Owner is on the All Exercises list page
    When the Owner points at the "Add Exercise" button
    Then the tooltip says "Add Exercise"

  @limit @component
  Scenario: The tooltip goes 1.5 s after the pointer leaves
    Given the Owner is on the All Exercises list page, pointing at the "Add Exercise" button
    When the pointer leaves and 1.5 s pass
    Then the tooltip is gone

  @nominal @component
  Scenario: A long press on the Add Exercise button shows its tooltip and opens nothing
    Given the Owner is on the All Exercises list page
    When the Owner holds "Add Exercise" down by touch
    Then the tooltip says "Add Exercise"
    And the "Add Exercise" sheet is closed

  @nominal @component
  Scenario: Tabbing to the Add Exercise button shows its tooltip
    Given the Owner is on the All Exercises list page
    When the Owner tabs to the "Add Exercise" button
    Then the tooltip says "Add Exercise"

  @limit @component
  Scenario: The Add Exercise button stays put when the page scrolls
    Given the Owner is on the All Exercises list page
    When the Owner scrolls the page down 600 px
    Then the "Add Exercise" button has not moved
    And the top app bar turns "rgb(27, 29, 34)"

  @nominal @component
  Scenario: The Add Exercise button opens an empty add sheet
    Given the Owner is on the All Exercises list page
    When the Owner taps the "Add Exercise" button
    Then the "Add Exercise" sheet opens with the name ""

  @nominal @component
  Scenario: Back closes the add sheet and the Add Exercise button shows again
    Given the Owner is on the All Exercises list page
    And the Owner taps the "Add Exercise" button
    When the Owner goes Back
    Then the "Add Exercise" sheet is closed
    And the "Add Exercise" button shows

  @violation @component
  Scenario: A release on the Add Exercise button after a press that started elsewhere opens nothing
    Given the Owner is on the All Exercises list page
    When a press starts outside "Add Exercise" and its release clicks it
    Then the "Add Exercise" sheet is closed

  @nominal @component
  Scenario: A script click on the Add Exercise button opens the add sheet
    Given the Owner is on the All Exercises list page
    When a script clicks "Add Exercise"
    Then the "Add Exercise" sheet opens with the name ""

  @nominal @component
  Scenario: Enter on the Add Exercise button opens the add sheet
    Given the Owner is on the All Exercises list page
    When the Owner tabs to the "Add Exercise" button
    And the Owner presses "Enter"
    Then the "Add Exercise" sheet opens with the name ""
