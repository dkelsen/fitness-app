Feature: Each Exercise has one item action, which acts at once and can be undone

  @nominal @component
  Scenario: The ⋮ menu of a row holds the one item action, with the focus on it
    Given a row for an Exercise "Menu Squat" that nothing uses
    When the Owner opens the ⋮ menu of the row
    Then the menu holds only "Delete"
    And "Delete" in the menu has the focus

  @limit @component
  Scenario: The ⋮ menu of a row at rest is not clipped by the row
    Given a row for an Exercise "Clip Squat" that nothing uses
    When the Owner opens the ⋮ menu of the row
    Then "Delete" in the menu shows below the row, in full

  @limit @component
  Scenario: The tooltip of a row's ⋮ shows in full, on a 412 px wide screen
    Given the Owner added "Tip Squat" and is on the Added by you page, 412 px wide
    When the Owner holds the ⋮ of "Tip Squat" down by touch
    Then the tooltip "More actions" shows in full, on the screen and over the row

  @nominal @component
  Scenario: The ⋮ menu of a row deletes the Exercise at once, and the list stays
    Given the Owner added "Menu Squat" and is on the Added by you page
    When the Owner picks "Delete" in the ⋮ menu of "Menu Squat"
    Then the snackbar says "Menu Squat" deleted
    And the Added by you list no longer shows "Menu Squat"
    And the app stayed on the page

  @nominal @component
  Scenario: Back closes the ⋮ menu of a row, and the list stays
    Given the Owner added "Box Squat" and is on the Added by you page, with its ⋮ menu open
    And the open menu is named after "Box Squat"
    When the Owner goes Back
    Then the menu is closed
    And the Added by you list shows "Box Squat"

  @nominal @motion @component
  Scenario: Back closes the ⋮ menu of a row with a 200 ms exit
    Given the Owner added "Exit Squat" and is on the Added by you page, with its ⋮ menu open
    When the Owner goes Back
    Then the menu leaves with a 200 ms exit
    And the ⋮ button of "Exit Squat" has the focus

  @violation @component
  Scenario: A drag that starts on the open ⋮ menu of a row does not move the row
    Given the Owner added "Drag Squat" and is on the Added by you page, with its ⋮ menu open
    When the Owner drags 150 px to the left from "Delete" in the menu
    Then the row of "Drag Squat" did not move

  @nominal @component
  Scenario: Escape closes the ⋮ menu of a row and gives the focus back to ⋮
    Given the Owner added "Box Squat" and is on the Added by you page, with its ⋮ menu open
    When the Owner presses Escape in the menu
    Then the menu is closed
    And the ⋮ button of "Box Squat" has the focus

  @nominal @component
  Scenario: Delete by keyboard from the ⋮ menu puts the focus on the next row as the row leaves
    Given the Owner added "Keys Squat 1" and "Keys Squat 2" and is on the Added by you page
    When the Owner deletes "Keys Squat 1" by keyboard from its ⋮ menu
    Then "Keys Squat 2" had the focus as soon as "Keys Squat 1" left the list
    And "Keys Squat 2" in the list has the focus

  @nominal @component
  Scenario: The page of an unused Exercise deletes it at once from the bar
    Given the Owner came to the page of "Pendulum Squat" from the Exercises page
    When the Owner taps Delete in the bar
    Then the app went back to "/exercises"
    And the snackbar says "Pendulum Squat" deleted
    And "Pendulum Squat" is gone from the Device
    And searching the Exercises page for "Pendulum Squat" offers Add "Pendulum Squat"

  @nominal @component
  Scenario: Delete in the bar keeps the Exercise on the page while the page leaves
    Given the Owner came to the page of "Leaving Squat" from the Exercises page
    When the Owner taps Delete in the bar
    Then the app went back to "/exercises"
    And the page showed "Leaving Squat" all along, and never "Nothing here"

  @nominal @component
  Scenario: The bar of an unused Exercise has Edit before Delete, and no ⋮ or Archive
    Given the Owner is on the page of "Hack Squat", primary Muscle "quads"
    Then the bar shows Edit before Delete, both at least 48 px wide, above the title
    And the bar has no "More actions" and no "Archive"

  @violation @component
  Scenario: A long press on Delete in the bar shows its tooltip and deletes nothing
    Given the Owner is on the page of "Long Squat", primary Muscle "quads"
    When the Owner holds "Delete" down by touch
    Then the tooltip says "Delete"
    And the page of "Long Squat" is still open

  @nominal @component
  Scenario: The bar shows Edit and Delete as outline icons
    Given the Owner is on the page of "Outline Squat", primary Muscle "quads"
    Then "Edit" and "Delete" in the bar show outline icons

  @limit @motion @component
  Scenario: The Undo message stays until the Owner acts, above the Add Exercise button
    Given the Owner is on the All Exercises list page with "Sissy Squat"
    When the Owner deletes "Sissy Squat" with its item action and 4.5 s pass
    Then the snackbar still offers Undo
    And the snackbar sits above the "Add Exercise" button and the navigation bar
    And the "Add Exercise" button is not animating

  @limit @motion @component
  Scenario: The Undo message never covers the Add Exercise button while it comes in
    Given the Owner is on the All Exercises list page with "Sissy Squat"
    When the Owner deletes "Sissy Squat" with its item action
    Then the snackbar never covers the "Add Exercise" button in the first 300 ms

  @nominal @component
  Scenario: Undo brings the deleted Exercise back, and the Add Exercise button stays put
    Given the Owner is on the All Exercises list page and deleted "Sissy Squat" with its item action
    When the Owner taps Undo in the snackbar
    Then the snackbar is gone
    And the "Add Exercise" button has not moved
    And "Sissy Squat" is on the Device again

  @nominal @motion @component
  Scenario: The row below a deleted row moves up over several frames
    Given the Owner added "Gap Squat 1" and "Gap Squat 2" and is on the Added by you page
    When the Owner picks "Delete" in the ⋮ menu of "Gap Squat 1"
    Then "Gap Squat 2" moves up over several frames

  @nominal @motion @component
  Scenario: Undo makes room for the row again over several frames
    Given the Owner added "Gap Squat 1" and "Gap Squat 2" and is on the Added by you page
    And the Owner deleted "Gap Squat 1" with its ⋮ menu
    When the Owner taps Undo in the snackbar
    Then "Gap Squat 2" moves down over several frames

  @nominal @component
  Scenario: Back from an Exercise page gives the focus back to its row
    Given the Owner added "Focus Squat" and opened its page from the Added by you page
    When the Owner goes Back
    Then "Focus Squat" in the list has the focus

  @nominal @component
  Scenario: Delete on an Exercise page goes back with the focus on the row that took its place
    Given the Owner added "Gone Squat A" and "Gone Squat B", and opened "Gone Squat A" from the Added by you page
    When the Owner taps Delete in the bar
    Then the app went back to "/exercises/added"
    And the snackbar says "Gone Squat A" deleted
    And "Gone Squat B" in the list has the focus

  @violation @component
  Scenario: An Undo that no longer fits says why in a dialog, not in a snackbar
    Given the Owner is on the All Exercises list page and deleted "Sissy Squat" with its item action
    And "Sissy Squat" came back on the Device another way
    When the Owner taps Undo in the snackbar
    Then the "Couldn't undo" dialog says "This Exercise is not Archived."
    And the snackbar is gone

  @nominal @component
  Scenario: OK closes the dialog that says why the Undo did not fit
    Given the Owner is on the All Exercises list page and deleted "Sissy Squat" with its item action
    And "Sissy Squat" came back on the Device another way
    And the Owner tapped Undo in the snackbar
    When the Owner presses OK on the "Couldn't undo" dialog
    Then the "Couldn't undo" dialog is closed
