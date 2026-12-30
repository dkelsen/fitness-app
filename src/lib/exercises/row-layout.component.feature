Feature: An Exercise row and its actions work by keyboard and by touch

  @nominal @component
  Scenario: The ⋮ menu closes on Tab
    Given an Exercise row for "Row Press", primary Muscle "Quads"
    And the Owner opened the ⋮ menu of the row
    When the Owner presses Tab in the menu
    Then the menu is closed

  @nominal @component
  Scenario: A tap outside the ⋮ menu closes it and gives the focus back to ⋮
    Given an Exercise row for "Row Press", primary Muscle "Quads"
    And the Owner opened the ⋮ menu of the row
    When the Owner taps outside the menu
    Then the menu is closed
    And ⋮ has the focus

  @nominal @component
  Scenario: Arrow keys move between rows, and between a row and its ⋮
    Given a lettered list of "Barbell Curl", "Barbell Row" and "Bench Dip"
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
    Given a lettered list of "Barbell Curl", "Barbell Row" and "Bench Dip"
    And the Owner focused the row "Barbell Row"
    When the Owner presses Space
    Then the row "Barbell Row" opened once
