@shared-server
Feature: The server hands out the changes in the order it stored them

  @nominal @sync
  Scenario: A later request with an earlier since gets every change stored since then, in order
    Given the laptop has read the log to its end
    When the phone sends the changes:
      | change | field | value       |
      | P1     | name  | "Bench 5x5" |
      | P2     | timed | true        |
      | P3     | tags  | {"a":[1,2]} |
    And the laptop sends the changes:
      | change | field | value       |
      | L1     | name  | "Squat 3x8" |
    And the laptop asks for the changes since the end it read
    Then the server answered the phone with the changes "P1, P2, P3"
    And the laptop got the changes "P1, P2, P3, L1", with rising seq numbers after the end it read
    And the laptop's answer ends at the seq of "L1", with no more
    And asking for the changes since the seq of "P2" gives "P3" and "L1"

  @limit @sync
  Scenario: The server answers with at most 1000 changes, and says when there are more
    Given the laptop has read the log to its end
    And the phone sent 1001 changes in batches of 500
    When the laptop asks for the changes since the end it read, and then since the end of that answer
    Then the first answer has 1000 changes and more, and ends at the seq of its last change
    And the second answer has no more
    And the two answers hold the 1001 changes in the order they were sent
    And asking for the changes since the seq of the first of them gives 1000 changes and no more
