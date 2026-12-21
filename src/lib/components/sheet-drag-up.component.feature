Feature: An upward drag on a half-height sheet first expands it to full height; then its content scrolls

  @nominal @component
  Scenario Outline: At half height, a finger swipe up on the <part> expands the sheet
    Given the Owner edits "Sheet Test Row", which has no primary Muscle yet
    And the Owner opened the "Primary Muscle" sheet and it has settled
    And the "Primary Muscle" sheet is at most half the screen tall
    When the Owner swipes up with a finger by 300 pixels on the <part>
    Then the "Primary Muscle" sheet grows taller
    And the "Primary Muscle" list is still at its top

    Examples:
      | part        |
      | Muscle list |
      | drag handle |

  @nominal @component
  Scenario: At full height, a finger swipe up on the Muscle list scrolls the list
    Given the Owner edits "Sheet Test Row", which has no primary Muscle yet
    And the Owner opened the "Primary Muscle" sheet and it has settled
    And the Owner expanded the "Primary Muscle" sheet to full height
    When the Owner swipes up with a finger by 300 pixels on "Lats"
    Then the "Primary Muscle" list has scrolled down
    And the "Primary Muscle" sheet is still at full height
