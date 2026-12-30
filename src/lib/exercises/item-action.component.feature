Feature: Each Exercise has one item action, which acts at once and can be undone

  @nominal @component
  Scenario: A row offers only its one item action, with the focus on it
    Given a row for an Exercise "Menu Squat" that nothing uses
    When the Owner asks for the actions of the row
    Then the only action offered is "Delete"
    And the "Delete" action has the focus

  @nominal @component
  Scenario: Deleting an Exercise from a list acts at once, and the list stays
    Given the Owner added "Menu Squat" and is on the Added by you page
    When the Owner deletes "Menu Squat" from its row
    Then the app confirms "Menu Squat" was deleted
    And the Added by you list no longer shows "Menu Squat"
    And the app stayed on the page

  @nominal @component
  Scenario: Back closes the ⋮ menu of a row, and the list stays
    Given the Owner added "Box Squat" and is on the Added by you page, with its ⋮ menu open
    And the open menu is named after "Box Squat"
    When the Owner goes Back
    Then the menu is closed
    And the Added by you list shows "Box Squat"

  @nominal @component
  Scenario: Closing a row's menu with Back gives the focus back to its ⋮
    Given the Owner added "Exit Squat" and is on the Added by you page, with its ⋮ menu open
    When the Owner goes Back
    Then the menu is closed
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
  Scenario: Deleting an unused Exercise from its page acts at once
    Given the Owner came to the page of "Pendulum Squat" from the Exercises page
    When the Owner deletes the Exercise from its page
    Then the app went back to "/exercises"
    And the app confirms "Pendulum Squat" was deleted
    And "Pendulum Squat" is gone from the Device
    And searching the Exercises page for "Pendulum Squat" offers Add "Pendulum Squat"

  @nominal @component
  Scenario: Deleting from the Exercise page never shows "Nothing here" on the way out
    Given the Owner came to the page of "Leaving Squat" from the Exercises page
    When the Owner deletes the Exercise from its page
    Then the app went back to "/exercises"
    And the page showed "Leaving Squat" all along, and never "Nothing here"

  @nominal @component
  Scenario: An unused Exercise can be edited or deleted, but not archived
    Given the Owner is on the page of "Hack Squat", primary Muscle "quads"
    Then the Exercise can be edited and deleted
    And the Exercise cannot be archived

  @violation @component
  Scenario: A long press on Delete in the bar shows its tooltip and deletes nothing
    Given the Owner is on the page of "Long Squat", primary Muscle "quads"
    When the Owner holds "Delete" down by touch
    Then the tooltip says "Delete"
    And the page of "Long Squat" is still open

  @limit @component
  Scenario: The offer to undo stays until the Owner acts
    Given the Owner is on the All Exercises list page with "Sissy Squat"
    When the Owner deletes "Sissy Squat" with its item action and 4.5 s pass
    Then the app still offers to undo it

  @nominal @component
  Scenario: Undoing a delete from a list brings the Exercise back
    Given the Owner is on the All Exercises list page and deleted "Sissy Squat" with its item action
    When the Owner undoes the delete
    Then "Sissy Squat" is on the Device again
    And the app no longer offers to undo it

  @nominal @component
  Scenario: Back from an Exercise page gives the focus back to its row
    Given the Owner added "Focus Squat" and opened its page from the Added by you page
    When the Owner goes Back
    Then "Focus Squat" in the list has the focus

  @nominal @component
  Scenario: Delete on an Exercise page goes back with the focus on the row that took its place
    Given the Owner added "Gone Squat A" and "Gone Squat B", and opened "Gone Squat A" from the Added by you page
    When the Owner deletes the Exercise from its page
    Then the app went back to "/exercises/added"
    And the app confirms "Gone Squat A" was deleted
    And "Gone Squat B" in the list has the focus

  @violation @component
  Scenario: An Undo that no longer fits says why, and is no longer offered
    Given the Owner is on the All Exercises list page and deleted "Sissy Squat" with its item action
    And "Sissy Squat" came back on the Device another way
    When the Owner undoes the delete
    Then the app says why it could not undo: "This Exercise is not Archived."
    And the app no longer offers to undo it

  @nominal @component
  Scenario: The Owner can dismiss the reason an Undo did not fit
    Given the Owner is on the All Exercises list page and deleted "Sissy Squat" with its item action
    And "Sissy Squat" came back on the Device another way
    And the Owner tried to undo the delete
    When the Owner dismisses the message
    Then the message is gone
