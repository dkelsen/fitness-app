Feature: "Start a Cycle" and "End Cycle" are first in the menu of a Program on the Programs page

  @limit @component
  Scenario: Back keeps what was typed
    Given the form "Start a Cycle" with "Upper Lower" picked and 6 Cycle Weeks
    When the Owner goes Back and taps "Keep editing"
    Then the form still has "Upper Lower" picked and 6 Cycle Weeks
