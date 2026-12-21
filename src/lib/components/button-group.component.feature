Feature: A connected button group shows one choice at a time by its shape and fill, and each button can be seen

  @nominal @component
  Scenario: A tap presses a button, which becomes fully round
    Given a "Logged as" button group of "Weight × reps" and "Seconds held", with "Weight × reps" pressed
    When the Owner taps "Seconds held" in the button group
    Then "Seconds held" is the only pressed button in the group
    And "Seconds held" is fully round
    And "Weight × reps" has the shared radius on its inner corners

  @nominal @component
  Scenario: The pressed button fills in accent with accent-ink text
    Given a "Logged as" button group of "Weight × reps" and "Seconds held", with "Weight × reps" pressed
    Then "Weight × reps" fills in accent with accent-ink text

  @nominal @component
  Scenario: Each button has a boundary that can be seen
    Given a "Logged as" button group of "Weight × reps" and "Seconds held", with "Weight × reps" pressed
    Then each button in the group has a boundary with a contrast of at least 3:1

  @nominal @component
  Scenario: The group fills its width, and each button is a full touch target
    Given a "Logged as" button group of "Weight × reps" and "Seconds held", with "Weight × reps" pressed
    Then the button group is as wide as its surface
    And each button in the group is at least 48 px high

  @nominal @component
  Scenario: Each button label is in the button type, 16 px at weight 500
    Given a "Logged as" button group of "Weight × reps" and "Seconds held", with "Weight × reps" pressed
    Then each button label in the group is 16 px at weight 500

  @nominal @component
  Scenario: A press shows a state layer in the button's own shape, and no browser tap highlight
    Given a "Logged as" button group of "Weight × reps" and "Seconds held", with "Weight × reps" pressed
    When the Owner holds a press on "Seconds held"
    Then "Seconds held" shows a state layer at about 10% opacity in its own shape, with no motion
    And no button in the group shows the browser's tap highlight
