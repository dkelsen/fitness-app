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
