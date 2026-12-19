@shared-server
Feature: Every sync answer carries the server's change log ID, which stays the same

  @nominal @sync
  Scenario: The change log ID stays the same with changes, after a restart and after a backup restore
    Given a new server
    When the phone sends no changes, then the change name "change log ID", then no changes to a restarted server, then no changes after a backup restore
    Then the four answers carry the same change log ID, which is a UUID

  @limit @sync
  Scenario: A database with no sync meta row gets a new change log ID, and then keeps it
    Given a new server
    And the phone sends no changes
    And the sync meta row is gone
    When the phone sends no changes twice
    Then both new answers carry the same change log ID, which is not the one before

  @violation @sync
  Scenario: The server stores no change from a Device that names another change log ID, and answers with its own
    Given the laptop has read the log to its end
    And the phone knows the server's change log ID
    When the phone sends "for the old log" for the change log ID "0193b3a0-0000-7000-a000-000000000001"
    And the phone sends "for this log" for the server's change log ID
    Then the first answer carries the server's change log ID and no changes
    And the second answer holds only "for this log"

  @nominal @sync
  Scenario Outline: The answer allows a fresh start only when the server is set up to allow it: <set up>
    When the phone syncs with a server where a fresh start is <set up>
    Then the answer says that a fresh start is <allowed>

    Examples:
      | set up      | allowed     |
      | allowed     | allowed     |
      | not allowed | not allowed |
      | not set     | not allowed |
