Feature: What can't happen during a Lifting Session asks the Owner to finish it first

  @violation @component
  Scenario Outline: The dialog names what the Owner wanted
    Given the Lifting Session "Push" in progress in a Cycle of "Push Pull Legs"
    When the Owner <step>
    Then the dialog says "Finish your Lifting Session first" and <text>
    And "Go to Push" opens the logging page of "Push"

    Examples:
      | step                                           | text                                                                      |
      | taps "End Cycle" for "Push Pull Legs"          | "Push is still in progress. Finish it before you end the Cycle."          |
      | taps "Start a Cycle" for "Upper Lower"         | "Push is still in progress. Finish it before you start a new Cycle."      |
      | taps Start on the Cycle Day page of "Pull"     | "Push is still in progress. Finish it before you start Pull."             |
      | taps "Redo this Cycle Day" on the done "Legs"  | "Push is still in progress. Finish it before you start Legs."             |
      | archives "Push Pull Legs" on the Programs page | "Push is still in progress. Finish it before you archive Push Pull Legs." |

  @violation @component
  Scenario Outline: A Lifting Session from another Device keeps what was typed
    Given a running Cycle of "Push Pull Legs" with Cycle Day 1, "Push", skipped and Cycle Day 2, "Pull", next
    And <form> is open with <typed>
    And another Device started a redo of "Push" in the meantime
    When the Owner taps <button>
    Then the dialog says "Finish your Lifting Session first" and <text>
    When the Owner taps "Cancel"
    Then <form> still has <typed>
    When the Owner taps <button> again, and then "Go to Push"
    Then the logging page of "Push" opens
    And after Back, Home shows with nothing open over it

    Examples:
      | form                                        | typed                                 | button | text                                                                 |
      | the sheet of Set 1 of "Cable Fly" in "Pull" | 20 × 12                               | Log    | "Push is still in progress. Finish it before you start Pull."        |
      | the form "Start a Cycle"                    | "Upper Lower" picked and 6 Cycle Weeks | Start  | "Push is still in progress. Finish it before you start a new Cycle." |
