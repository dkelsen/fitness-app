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
  Scenario: A row of three lines (a name that wraps, then the Muscle) keeps ⋮ centred
    Given an Exercise row for "Barbell Close-Grip Bench Press With A Long Pause Wrap", primary Muscle "Quads", with the page margins
    Then the name wraps, with the Muscle on the line below, in line with the name
    And the row is at least 88 pixels tall, with ⋮ centred on it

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
  Scenario: A row runs edge to edge on the page background, and its text keeps the page margin
    Given an Exercise row for "Edge Press", primary Muscle "Quads", with the page margins
    Then the row spans the full width of the page, past the page margins
    And the name starts at the page margin
    And the row is filled with the page background

  @nominal @component
  Scenario: A row of two lines is 72 px tall, and a row of one line 56 px
    Given an Exercise row for "Tall Press", primary Muscle "Quads", with the page margins
    Then the row is 72 px tall
    Given an Exercise row for "Short Press" with no Muscle line, with the page margins
    Then the row is 56 px tall

  @nominal @component
  Scenario: Arrow keys move between rows, and between a row and its ⋮
    Given a lettered list of "Barbell Curl", "Barbell Row" and "Bench Dip", with the page margins
    And the Owner focused the row "Barbell Curl"
    When the Owner presses ArrowDown twice
    Then the focus is on the row "Bench Dip"
    When the Owner presses ArrowUp
    Then the focus is on the row "Barbell Row"
    When the Owner presses ArrowRight
    Then the focus is on ⋮ of "Barbell Row"
    When the Owner presses ArrowLeft
    Then the focus is on the row "Barbell Row"

  @nominal @component
  Scenario: Space on a focused row opens it
    Given a lettered list of "Barbell Curl", "Barbell Row" and "Bench Dip", with the page margins
    And the Owner focused the row "Barbell Row"
    When the Owner presses Space
    Then the row "Barbell Row" opened once
