Feature: The top app bar stays at the top and shows the title small once the headline is under it

  @nominal @component
  Scenario: After a scroll down a long sub-page, the Owner still sees its title and can go Back
    Given a long sub-page titled "All Exercises"
    When the Owner scrolls the page down by 600 pixels
    Then the title "All Exercises" still shows at the top of the Page
    And Back is on the screen

  @limit @component
  Scenario: The Owner can read the whole of a long title
    Given a long sub-page titled "Single-Arm Dumbbell Bulgarian Split Squat with Pause"
    Then the Owner can read all of the title "Single-Arm Dumbbell Bulgarian Split Squat with Pause"
