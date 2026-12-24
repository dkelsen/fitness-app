Feature: A retired starter Exercise, such as Weighted Crunch, has the starting value deleted, so it is hidden after a Device rebuilds

  @nominal @domain
  Scenario: An untouched Weighted Crunch is hidden after the update
    Given a Device that shows the starter "Weighted Crunch", with no change to it in the log
    When the Device updates to this version and rebuilds its data
    Then the library doesn't show "Weighted Crunch"
    And the rebuild wrote 0 changes

  @limit @domain
  Scenario: A renamed Weighted Crunch still stays hidden
    Given a Device where the Owner renamed the starter "Weighted Crunch" to "Cable Crunch Heavy"
    When the Device updates to this version and rebuilds its data
    Then the library doesn't show "Cable Crunch Heavy"
    And the rename is still in the log
