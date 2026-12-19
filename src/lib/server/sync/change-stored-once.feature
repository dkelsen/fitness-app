@shared-server
Feature: The server keeps each change once, however often a Device sends it

  @nominal @sync
  Scenario: Changes sent again are stored once, in the order they first came
    Given the laptop has read the log to its end
    And the phone made the change "A", name "Deadlift", and the change "B", deleted true
    When the phone sends the batches "A"; "A, B"; "A"; "B, B"
    Then the laptop pulls the changes "A, B" since the end it read

  @limit @sync
  Scenario: A change whose answer was lost is stored once when the phone sends it again
    Given the phone's connection drops on the answer to its next sync
    And the phone adds "Lunges"
    When the phone tries to sync
    And the Devices sync in this order: phone, tablet
    Then the sync failed with "The connection dropped"
    And the tablet pulled these changes to "Lunges", in this order:
      | field | value    |
      | name  | "Lunges" |
    And the phone shows "Lunges" as:
      | name | Lunges |
    And the tablet shows "Lunges" as:
      | name | Lunges |
