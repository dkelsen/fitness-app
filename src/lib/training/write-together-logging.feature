Feature: A step that changes several records saves all of them or none

  @violation @domain
  Scenario Outline: The Device's storage fails in the middle
    Given <start>
    And the Device's storage fails after the 1st record of the next step
    When the Owner <step>
    Then the step is refused because it could not be saved
    And <result>

    Examples:
      | start                                                                | step                                                                      | result                                                               |
      | the logging page of "Push" with nothing logged                       | logs Set 1 of "Cable Fly"                                                 | no Lifting Session is in progress                                    |
      | a running Cycle of "Push Pull Legs"                                  | starts a Cycle of "Upper Lower"                                           | the Cycle of "Push Pull Legs" still runs                             |
      | the Lifting Session "Push" in progress with "Barbell Bench Press"    | swaps it to "Dumbbell Bench Press" and updates the Workout Day            | today and "Push" in the Program both still hold "Barbell Bench Press" |
