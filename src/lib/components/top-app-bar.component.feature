Feature: The top app bar stays at the top and shows the title small once the headline is under it

  @nominal @component
  Scenario: On a long sub-page, the bar stays at the top on scroll and shows "All Exercises" small
    Given a long sub-page titled "All Exercises"
    And the bar does not show "All Exercises" small
    When the Owner scrolls the page down by 600 pixels
    Then the bar shows "All Exercises" small
    And the bar is at the top of the screen
    And Back is on the screen

  @limit @component
  Scenario: A long headline shows in full, on two lines at most
    Given a long sub-page titled "Single-Arm Dumbbell Bulgarian Split Squat with Pause"
    Then the headline shows "Single-Arm Dumbbell Bulgarian Split Squat with Pause" in full, on 2 lines at most

  @nominal @component
  Scenario: A short headline keeps the headline size
    Given a long sub-page titled "Leg Press"
    Then the headline shows "Leg Press" in full, at 28 px

  @limit @component
  Scenario: A very long headline stops shrinking at 24 px and wraps to more lines
    Given a long sub-page titled "Single-Arm Dumbbell Bulgarian Split Squat with Pause and Band Resistance Hold"
    Then the headline shows "Single-Arm Dumbbell Bulgarian Split Squat with Pause and Band Resistance Hold" in full, at 24 px

  @limit @component
  Scenario: A headline too long for 3 lines at 24 px shows 3 lines and ends with "…"
    Given a long sub-page titled "Single-Arm Dumbbell Bulgarian Split Squat with Pause and Band Resistance Hold on a Deficit Platform with Tempo and Isometric Bottom Pause for Extra Time Under Tension"
    Then the headline shows 3 lines at 24 px, cut off with "…"

  @limit @component
  Scenario: A page with a subtitle and no Back shows its title and its subtitle
    Given a page with no Back, titled "Leg Press", with the subtitle "Legs"
    Then the headline shows "Leg Press" in full, at 28 px
    And the subtitle "Legs" shows under the headline "Leg Press"

  @limit @component
  Scenario: A page with an action and no Back shows its title
    Given a page with no Back, titled "Leg Press", with the action "Edit"
    Then the headline shows "Leg Press" in full, at 28 px
