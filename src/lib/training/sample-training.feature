Feature: Sample training shows each special case of Progress

  @nominal @domain
  Scenario: The Owner loads the sample training
    Given a Device without Lifting Sessions
    When the Owner loads the sample training
    Then Progress lists these Exercises:
      | Exercise                 | what it shows                                           |
      | Sample Two Sessions      | two Lifting Sessions on one day                         |
      | Sample Comeback          | 12 days, a break of 5 months, then one day              |
      | Sample Weight Added      | 8 days without weight, then 4 days with 5 to 10 kg      |
      | Sample One Day           | one day only                                            |
      | Sample Archived          | 12 days, and the label "Archived"                       |
      | Sample Stopped           | 12 days, the last one 5 months ago                      |

  @limit @domain
  Scenario: Loading it twice adds nothing
    Given the Owner loaded the sample training
    When the Owner loads the sample training again
    Then Progress shows the same Exercises and days as before

  @limit @domain
  Scenario: A running Cycle goes on
    Given a Cycle of "Push Pull" that started on 1 December is running
    When the Owner loads the sample training
    Then the Cycle of "Push Pull" is still running
