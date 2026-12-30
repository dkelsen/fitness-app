Feature: A ⋮ menu opens alone and closes on Esc or a press outside it

  @nominal @component
  Scenario: In search over a list, ⋮ opens one menu, and Esc closes only the menu
    Given the Owner searches on a page with a FAB
    When the Owner taps "More actions for Row One" in search
    Then one menu is open
    When the Owner presses "Escape"
    Then no menu is open
    And search is still open

  @nominal @component
  Scenario: A press outside an open ⋮ menu closes it at once, before any click
    Given a page with a FAB
    When the Owner taps "More actions for Row One"
    And the Owner presses outside the menu without letting go
    Then no menu is open

  @violation @component
  Scenario: A tap outside the menu on a row link closes the menu and does not open the row
    Given a page with a FAB
    When the Owner taps "More actions for Row One"
    And the Owner presses outside the menu and the click lands on the link "Row One"
    Then no menu is open
    And the row did not open

  @nominal @component
  Scenario: A ⋮ menu opened by keyboard rings its first item
    Given a page with a FAB
    When the Owner tabs to "More actions for Row One" and presses "Enter"
    Then the first menu item has the focus ring

  @nominal @component
  Scenario: A ⋮ menu opened by a tap does not ring its first item
    Given a page with a FAB
    When the Owner taps "More actions for Row One"
    Then the first menu item has the focus but no focus ring

  @violation @component
  Scenario Outline: After a finger tap on ⋮ and <back>, ⋮ has the focus with no focus ring and no tooltip
    Given a page with a FAB
    When the Owner taps "More actions for Row One" with a finger
    And the first menu item has the focus but no focus ring
    And the Owner <goes back>
    Then "More actions for Row One" has the focus but no focus ring
    And no tooltip says "More actions"

    Examples:
      | back          | goes back                                                     |
      | Back          | goes Back                                                     |
      | a tap outside | taps outside the menu with a finger and lifts it after 200 ms |

  @violation @component
  Scenario: After a finger tap on ⋮ and Esc, ⋮ has the focus ring, as after Esc on a sheet or dialog
    Given a page with a FAB
    When the Owner taps "More actions for Row One" with a finger
    And the first menu item has the focus but no focus ring
    And the Owner presses "Escape"
    Then "More actions for Row One" has the focus ring

  @nominal @component
  Scenario: After a keyboard open of ⋮ and Back, ⋮ has the focus ring
    Given a page with a FAB
    When the Owner tabs to "More actions for Row One" and presses "Enter"
    And the first menu item has the focus ring
    And the Owner goes Back
    Then "More actions for Row One" has the focus ring


  @violation @component
  Scenario: A release on ⋮ after a press that started elsewhere opens no menu
    Given a page with a FAB
    When a press starts outside "More actions for Row One" and its release clicks it
    Then no menu is open

  @nominal @component
  Scenario: A script click on ⋮ still opens its menu
    Given a page with a FAB
    When a script clicks "More actions for Row One"
    Then one menu is open

  @violation @component
  Scenario: After a long press on ⋮ in a swipeable row, the first Enter on ⋮ opens its menu
    Given a swipeable row with a ⋮ menu "More actions for Row Two"
    When the Owner holds "More actions for Row Two" down by touch
    And the Owner tabs to "More actions for Row Two" and presses "Enter"
    Then one menu is open

  @violation @component
  Scenario: After a long press on ⋮ with no click after it, the first Enter on ⋮ opens its menu
    Given a page with a FAB
    When the Owner holds "More actions for Row One" down by touch, and no click follows
    And the Owner tabs to "More actions for Row One" and presses "Enter"
    Then one menu is open

  @violation @motion @component
  Scenario: A tap on a menu item works while the ⋮ menu still opens
    Given a page with a FAB
    When the Owner taps "More actions for Row One", and 50 ms later taps the last menu item with a finger
    Then the last menu item ran once
