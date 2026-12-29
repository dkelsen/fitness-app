Feature: Home shows the running Cycle, or how to start one

  @nominal @component
  Scenario: A running Cycle
    Given a running Cycle of "Push Pull Legs" in Cycle Week 3, with Cycle Day 1 done, Cycle Day 2 next and Cycle Day 3 skipped
    When the Owner opens Home
    Then Home shows "Push Pull Legs" and Cycle Week 3 is chosen
    And the cards read "Cycle Day 1 · Legs · Done", "Cycle Day 2 · Next · Push" with Start, "Cycle Day 3 · Pull · Skipped" and "Cycle Day 4 · Legs"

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
      | state                                                                                    | title              | button          |
      | the Program "Push Pull Legs" and no Cycle                                                | "No Cycle running" | "Start a Cycle" |
      | no Program that can start a Cycle                                                        | "No Cycle running" | "New Program"   |
      | a finished Cycle of "Push Pull Legs"                                                     | "Cycle finished"   | "Start a Cycle" |
      | a finished Cycle of "Push Pull Legs", which is the only Program and now has no Exercises | "Cycle finished"   | "New Program"   |

  @nominal @component
  Scenario: After a finished Cycle, its Program is already picked
    Given a finished Cycle of "Push Pull Legs"
    When the Owner taps "Start a Cycle"
    Then the form has "Push Pull Legs" picked and 10 Cycle Weeks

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
