@shared-server
Feature: Every sync answer carries the restore number, and a backup restore raises it

  @nominal @sync
  Scenario: A backup restore raises the restore number from 0 to 1
    Given a new server
    And the phone sends no changes, and then the change name "Rows"
    And both answers carried the restore number 0
    When a backup restore runs
    Then the restore set the restore number to 1
    And the next answer to the phone carries the restore number 1

  @limit @sync
  Scenario: With no sync meta row the server answers with restore number 0, and a restore raises it to 1
    Given a new server with no sync meta row
    And the phone sends no changes twice
    And both answers carried the restore number 0
    When a backup restore runs
    Then the restore set the restore number to 1
    And the next answer to the phone carries the restore number 1

  @limit @sync
  Scenario: A restore that finds no sync meta row sets the restore number to 1
    Given a new server with no sync meta row
    When a backup restore runs
    Then the restore set the restore number to 1
    And the next answer to the phone carries the restore number 1
