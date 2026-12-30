Feature: A segmented button shows one choice by a check mark and its fill, and each button can be seen

  @nominal @component
  Scenario: Picking one option drops the one picked before
    Given the choice "Logged as" between "Weight × reps" and "Seconds held", set to "Weight × reps"
    When the Owner picks the option "Seconds held"
    Then only the option "Seconds held" is picked
