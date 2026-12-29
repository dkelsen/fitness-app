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
