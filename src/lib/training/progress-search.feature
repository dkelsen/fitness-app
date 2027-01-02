Feature: The search on Progress finds only Exercises with results

  @nominal @domain
  Scenario: The newest match is first, also when it is Archived
    Given the Owner last did Leg Curl on 20 December
    And the Owner last did the Archived Dumbbell Curl on 26 December
    When the Owner searches Progress for "curl"
    Then the search shows "Dumbbell Curl, Leg Curl"

  @violation @domain
  Scenario: An Exercise without results is not found
    Given the Owner never did Drag Curl
    When the Owner searches Progress for "drag"
    Then the search shows no Exercise
