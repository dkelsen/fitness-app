Feature: Every icon button names itself in a tooltip on a long press, one tooltip at a time

  @violation @component
  Scenario: A long press on ← in search shows its tooltip and keeps search open
    Given the Owner searches on a page with a FAB
    When the Owner holds "Back" down by touch
    Then the tooltip "Back" shows
    And search is still open

  @violation @component
  Scenario: A long press on Clear in search shows its tooltip and clears nothing
    Given the Owner searches on a page with a FAB
    And the Owner typed "row" in search
    When the Owner holds "Clear search" down by touch
    Then the tooltip "Clear search" shows
    And search still says "row"

  @violation @component
  Scenario: A long press on ✕ of a full-screen dialog shows its tooltip and keeps the dialog open
    Given a page with a FAB, with a full-screen dialog open
    When the Owner holds "Close" down by touch
    Then the tooltip "Close" shows
    And the full-screen dialog is still open

  @violation @component
  Scenario: A long press on ✕ of the snackbar shows its tooltip and keeps the snackbar
    Given a page with a FAB
    And a snackbar says "Row One deleted" with Undo
    When the Owner holds "Close message" down by touch
    Then the tooltip "Close message" shows
    And the snackbar still says "Row One deleted"

  @violation @component
  Scenario: A long press on ⋮ shows its tooltip and opens no menu
    Given a page with a FAB
    When the Owner holds "More actions for Row One" down by touch
    Then the tooltip "More actions" shows
    And no menu is open

  @nominal @component
  Scenario: A new tooltip closes the one before it
    Given the Owner is on the page of "Tip Squat", primary Muscle "quads"
    When the Owner holds "Edit" down by touch
    And the Owner holds "Delete" down by touch
    Then the tooltip says "Delete"
    And no tooltip says "Edit"

  @nominal @motion @component
  Scenario: A tooltip grows down from its bar button, and leaves with a 200 ms exit
    Given the Owner is on the page of "Grow Squat", primary Muscle "quads"
    When the Owner holds "Edit" down by touch
    Then the tooltip "Edit" grew down from its button
    And the tooltip "Edit" leaves with a 200 ms exit

  @nominal @component
  Scenario: A mouse click on Edit opens the Edit sheet and hides the "Edit" tooltip
    Given the Owner is on the page of "Click Squat", primary Muscle "quads"
    When the Owner clicks "Edit" with a mouse
    Then the "Edit Exercise" dialog shows
    And no tooltip says "Edit"

  @violation @component
  Scenario: Scrolling the page hides the tooltip of a focused ⋮
    Given a long page with a FAB
    When the Owner tabs to "More actions for Row One"
    Then the tooltip "More actions" shows
    When the Owner scrolls the page down by 400 pixels
    Then no tooltip says "More actions"

  @violation @component
  Scenario: A dialog that opens over ✕ hides its tooltip at once
    Given a page with a FAB, with a full-screen dialog open
    When the Owner tabs to "Close"
    Then the tooltip "Close" shows
    When the "Discard changes?" dialog opens over the full-screen dialog
    Then no tooltip says "Close"

  @violation @motion @component
  Scenario: Enter on Edit opens the dialog, and the "Close" tooltip shows under ✕, not where ✕ was while the dialog slid up
    Given the Owner is on the page of "Enter Squat", primary Muscle "quads"
    When the Owner tabs to "Edit" and presses "Enter"
    Then the tooltip "Close" shows
    And the tooltip "Close" sits 4 px under its button

  @violation @motion @component
  Scenario: Tab moves on from ✕ while the dialog slides up, and the "Close" tooltip never shows
    Given the Owner is on the page of "Leave Squat", primary Muscle "quads"
    When the Owner tabs to "Edit" and presses "Enter"
    And the Owner tabs on from "Close" while it still moves
    Then no tooltip "Close" shows once its button stops moving

  @violation @component
  Scenario: A long press while the page fades in shows the tooltip at once
    Given the Owner is on the page of "Fade Squat", primary Muscle "quads"
    And the page fades in over 10 s
    When the Owner holds "Edit" down by touch
    Then the tooltip "Edit" shows
