Feature: An Exercise row is a Material 3 list item, with dividers between rows and a ⋮ menu

  @nominal @component
  Scenario: In a lettered list, dividers go between rows only
    Given a lettered list of "Barbell Curl", "Barbell Row" and "Bench Dip", with the page margins
    Then the first row has no divider, and the last row none below it
    And each row after the first has a divider above it

  @nominal @component
  Scenario: A row of two lines shows the name, the Muscle under it, and ⋮ centred
    Given an Exercise row for "Row Press", primary Muscle "Quads", with the page margins
    Then the name is one line, with the Muscle on the line below, in line with the name
    And ⋮ is centred on the row

  @limit @component
  Scenario: A row of three lines (a name that wraps, then the Muscle) puts ⋮ at the top
    Given an Exercise row for "Barbell Close-Grip Bench Press With A Long Pause Wrap", primary Muscle "Quads", with the page margins
    Then the name wraps, with the Muscle on the line below, in line with the name
    And the row is at least 88 pixels tall, with ⋮ at its top

  @nominal @component
  Scenario: The ⋮ menu closes on Tab
    Given an Exercise row for "Row Press", primary Muscle "Quads", with the page margins
    And the Owner opened the ⋮ menu of the row
    When the Owner presses Tab in the menu
    Then the menu is closed

  @nominal @component
  Scenario: A tap outside the ⋮ menu closes it and gives the focus back to ⋮
    Given an Exercise row for "Row Press", primary Muscle "Quads", with the page margins
    And the Owner opened the ⋮ menu of the row
    When the Owner taps outside the menu
    Then the menu is closed
    And ⋮ has the focus

  @nominal @component
  Scenario: A row runs edge to edge on surface, and its text keeps the page margin
    Given an Exercise row for "Edge Press", primary Muscle "Quads", with the page margins
    Then the row spans the full width of the page, past the page margins
    And the name starts at the page margin
    And the row is filled with surface

  @nominal @component
  Scenario: A row of two lines is 72 px tall, and a row of one line 56 px
    Given an Exercise row for "Tall Press", primary Muscle "Quads", with the page margins
    Then the row is 72 px tall
    Given an Exercise row for "Short Press" with no Muscle line, with the page margins
    Then the row is 56 px tall
