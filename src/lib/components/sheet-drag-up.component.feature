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

  @limit @component
  Scenario: At half height, a swipe up on a list scrolled to the picked Muscle expands the sheet
    Given the Owner edits "Sheet Test Row", whose primary Muscle is "Obliques"
    And the Owner opened the "Primary Muscle" sheet and it has settled
    And the "Primary Muscle" sheet is at most half the screen tall
    And the "Primary Muscle" list has scrolled down
    When the Owner swipes up with a finger by 300 pixels on "Obliques"
    Then the "Primary Muscle" sheet grows taller

  @limit @component
  Scenario: At half height, a swipe down on a list scrolled to the picked Muscle closes it
    Given the Owner edits "Sheet Test Row", whose primary Muscle is "Obliques"
    And the Owner opened the "Primary Muscle" sheet and it has settled
    And the "Primary Muscle" sheet is at most half the screen tall
    And the "Primary Muscle" list has scrolled down
    When the Owner swipes down with a finger by 150 pixels on "Abs"
    Then the "Primary Muscle" sheet is closed

  @limit @component @motion
  Scenario: At half height, a drag up on a scrolled list grows the sheet from its bottom edge
    Given the Owner edits "Sheet Test Row", whose primary Muscle is "Obliques"
    And the Owner opened the "Primary Muscle" sheet and it has settled
    And the "Primary Muscle" sheet is at most half the screen tall
    And the "Primary Muscle" list has scrolled down
    When the Owner drags "Obliques" up by 200 pixels, holds it, and lets go
    Then while held, the "Primary Muscle" sheet was taller than at half height, with its bottom edge at the screen bottom
    And after the Owner let go, "Obliques" never moved down
    And the "Primary Muscle" sheet is at full height
