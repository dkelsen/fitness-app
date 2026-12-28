Feature: Home shows the running Cycle, or how to start one

  @nominal @component
  Scenario: Start goes straight to logging, and the card opens the Cycle Day
    Given a running Cycle with "Push" next
    When the Owner taps Start on the card of "Push"
    Then the logging page of "Push" opens
    And after Back, a tap on the rest of that card opens the Cycle Day page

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
