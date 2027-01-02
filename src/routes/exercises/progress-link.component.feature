Feature: An Exercise with results links to its Progress

  @nominal @component
  Scenario: Back returns to the Exercise
    Given the Owner opened Progress from the page of Back Squat
    When the Owner goes back
    Then the page of Back Squat shows

  @violation @component
  Scenario: An Exercise without results has no link
    Given the Owner never did Drag Curl
    When the Owner opens the page of Drag Curl
    Then the page has no link to Progress
