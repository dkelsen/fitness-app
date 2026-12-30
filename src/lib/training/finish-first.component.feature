Feature: What can't happen during a Lifting Session asks the Owner to finish it first

  @violation @component
  Scenario Outline: The refusal names what the Owner wanted
    Given the Lifting Session "Push" in progress in a Cycle of "Push Pull Legs"
    When the Owner <action>
    Then the app asks the Owner to finish the Lifting Session first: <text>
    And the Owner can go straight to the Lifting Session "Push"

    Examples:
      | action                                        | text                                                                      |
      | tries to end the Cycle of "Push Pull Legs"    | "Push is still in progress. Finish it before you end the Cycle."          |
      | tries to start a new Cycle of "Upper Lower"   | "Push is still in progress. Finish it before you start a new Cycle."      |
      | tries to start the Cycle Day "Pull"           | "Push is still in progress. Finish it before you start Pull."             |
      | tries to redo the done Cycle Day "Legs"       | "Push is still in progress. Finish it before you start Legs."             |
      | tries to archive the Program "Push Pull Legs" | "Push is still in progress. Finish it before you archive Push Pull Legs." |

  @violation @component
  Scenario Outline: A Lifting Session from another Device keeps what was typed
    Given a running Cycle of "Push Pull Legs" with Cycle Day 1, "Push", skipped and Cycle Day 2, "Pull", next
    And the Owner has <entered>
    And another Device started a redo of "Push" in the meantime
    When the Owner tries to <action>
    Then the app asks the Owner to finish the Lifting Session first: <text>
    When the Owner cancels
    Then <kept>
    When the Owner tries to <action> again, and then goes to the Lifting Session "Push"
    Then the logging page of "Push" opens
    And after Back, Home shows with nothing open over it

    Examples:
      | entered                                                | action          | text                                                                 | kept                                                               |
      | entered 20 × 12 for Set 1 of "Cable Fly" in "Pull"     | log the Set     | "Push is still in progress. Finish it before you start Pull."        | 20 × 12 is still entered for Set 1 of "Cable Fly" in "Pull"        |
      | picked "Upper Lower" and 6 Cycle Weeks for a new Cycle | start the Cycle | "Push is still in progress. Finish it before you start a new Cycle." | "Upper Lower" and 6 Cycle Weeks are still picked for the new Cycle |
