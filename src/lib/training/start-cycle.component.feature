Feature: "Start a Cycle" and "End Cycle" are first in the menu of a Program on the Programs page

  @nominal @component
  Scenario: Starting while another Cycle runs asks first
    Given a running Cycle of "Push Pull Legs" and the Program "Upper Lower"
    When the Owner taps "Start a Cycle" in the menu of "Upper Lower"
    Then the dialog says "End your current Cycle?" and "Push Pull Legs ends when you start the new Cycle. Your logged Sets stay in History."
    And Continue opens the form with "Upper Lower" picked

  @nominal @component
  Scenario: Ending the running Cycle
    Given a running Cycle of "Push Pull Legs"
    When the Owner taps "End Cycle" in the menu of "Push Pull Legs"
    Then the dialog says "End your current Cycle?" and "Your logged Sets stay in History."
    And "End Cycle" in the dialog ends the Cycle

  @limit @component
  Scenario Outline: What the menu starts with
    Given the Program "Push Pull Legs" <state>
    When the Owner opens the menu of "Push Pull Legs"
    Then it <offer>

    Examples:
      | state                | offer                                       |
      | with no Cycle        | offers "Start a Cycle" and not "End Cycle"  |
      | with a running Cycle | offers "End Cycle" and not "Start a Cycle"  |
      | with no Exercises    | offers neither                              |

  @limit @component
  Scenario: Back keeps what was typed
    Given the form "Start a Cycle" with "Upper Lower" picked and 6 Cycle Weeks
    When the Owner goes Back and taps "Keep editing"
    Then the form still has "Upper Lower" picked and 6 Cycle Weeks

  @violation @component
  Scenario: The Device can't save the end of a Cycle
    Given a running Cycle of "Push Pull Legs"
    And the Device can't save
    When the Owner taps "End Cycle" in the menu of "Push Pull Legs"
    And the Owner taps "End Cycle"
    Then the dialog says "Couldn't end the Cycle" and "This Device could not save it. Try again."
    When the Device can save again
    And the Owner taps "OK"
    Then the dialog says "End your current Cycle?" and "Your logged Sets stay in History."
    And "End Cycle" in the dialog ends the Cycle

  @nominal @motion @component
  Scenario: Continue keeps the focus in the form
    Given a running Cycle of "Push Pull Legs" and the Program "Upper Lower"
    When the Owner taps "Start a Cycle" in the menu of "Upper Lower"
    And the Owner taps "Continue"
    Then the question closes and the focus is in the form "Start a Cycle"
