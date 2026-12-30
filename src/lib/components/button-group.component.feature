Feature: A segmented button holds one choice at a time

  @nominal @component
  Scenario: Picking one option drops the one picked before
    Given the choice "Logged as" between "Weight × reps" and "Seconds held", set to "Weight × reps"
    When the Owner picks the option "Seconds held"
    Then only the option "Seconds held" is picked
