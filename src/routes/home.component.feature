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

  @nominal @component
  Scenario: Back from a Cycle Day shows the current Cycle Week
    Given Home with a running Cycle of "Push Pull Legs"
    When the Owner chooses Cycle Week 2
    And the Owner opens Cycle Day 1
    And the Owner goes Back
    Then Home shows the Cycle of "Push Pull Legs" with 10 Cycle Weeks and Cycle Week 1 chosen
