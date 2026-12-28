Feature: Home shows the running Cycle, or how to start one

  @limit @component
  Scenario Outline: Home without a running Cycle
    Given <state>
    When the Owner opens Home
    Then Home shows <title> and the button <button>

    Examples:
      | state                                     | title              | button          |
      | the Program "Push Pull Legs" and no Cycle | "No Cycle running" | "Start a Cycle" |
      | no Program that can start a Cycle         | "No Cycle running" | "New Program"   |

  @limit @component
  Scenario: Back from New Program returns to Home
    Given no Program that can start a Cycle, and the Owner tapped "New Program" on Home
    When the Owner goes Back
    Then Home shows
