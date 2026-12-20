Feature: A swipe that snaps back leaves the next tap on the row working

  @nominal @component
  Scenario: A tap after a short touch drag that snaps back opens the row
    Given a swipeable row "Tab Two"
    When the Owner drags the row 30 px to the left by touch and lets go
    And the Owner taps the button in the row
    Then the row's tap ran once

  @nominal @component
  Scenario: The open swipe action names its item
    Given a swipeable row "Tab Two"
    When the Owner drags the row 70 px to the left by touch and lets go
    Then the row shows the button "Delete Tab Two"
