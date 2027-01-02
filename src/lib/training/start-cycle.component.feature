Feature: The Owner starts and ends a Cycle from a Program on the Programs page, and is asked before a running Cycle ends

  @nominal @component
  Scenario: Starting while another Cycle runs asks first
    Given a running Cycle of "Push Pull Legs" and the Program "Upper Lower"
    When the Owner asks to start a Cycle of "Upper Lower"
    Then the app asks "End your current Cycle?": "Push Pull Legs ends when you start the new Cycle. Your logged Sets stay in Progress."
    And after the Owner goes on, "Upper Lower" is picked for the new Cycle

  @nominal @component
  Scenario: Ending the running Cycle
    Given a running Cycle of "Push Pull Legs"
    When the Owner asks to end the Cycle of "Push Pull Legs"
    Then the app asks "End your current Cycle?": "Your logged Sets stay in Progress."
    And the Owner can then end the Cycle

  @limit @component
  Scenario Outline: What the Owner can do with a Program
    Given the Program "Push Pull Legs" <state>
    When the Owner looks at what can be done with "Push Pull Legs"
    Then the Owner can <offer>

    Examples:
      | state                | offer                           |
      | with no Cycle        | start a Cycle but not end one   |
      | with a running Cycle | end the Cycle but not start one |
      | with no Exercises    | neither start nor end a Cycle   |

  @limit @component
  Scenario: Back keeps what was typed
    Given the Owner is starting a Cycle of "Upper Lower" with 6 Cycle Weeks
    When the Owner goes Back and chooses to keep editing
    Then "Upper Lower" and 6 Cycle Weeks are still picked for the new Cycle

  @violation @component
  Scenario: The Device can't save the end of a Cycle
    Given a running Cycle of "Push Pull Legs"
    And the Device can't save
    When the Owner asks to end the Cycle of "Push Pull Legs"
    And the Owner confirms ending the Cycle
    Then the app tells the Owner "Couldn't end the Cycle": "This Device could not save it. Try again."
    When the Device can save again
    And the Owner dismisses the message
    Then the app asks "End your current Cycle?": "Your logged Sets stay in Progress."
    And the Owner can then end the Cycle

  @nominal @motion @component
  Scenario: Going on to the new Cycle keeps the focus there
    Given a running Cycle of "Push Pull Legs" and the Program "Upper Lower"
    When the Owner asks to start a Cycle of "Upper Lower"
    And the Owner agrees to end the current Cycle
    Then the question is gone and the focus is on the new Cycle
