Feature: "Already have it?" shows at most five close matches, as search finds them, with Archived ones last

  @nominal @component
  Scenario: Adding a close name shows the match under "Already have it?"
    Given the Owner added "Zeller Press" and is adding "Zeller Pr" from search
    Then "Already have it?" offers "Zeller Press"

  @nominal @component
  Scenario: Tapping a match under "Already have it?" opens that Exercise
    Given the Owner added "Zeller Press" and is adding "Zeller Pr" from search
    When the Owner taps "Zeller Press" under "Already have it?"
    Then the "Add Exercise" sheet is closed
    And the app went to the page of "Zeller Press"

  @limit @component
  Scenario: The match goes when the name no longer matches, and comes back
    Given the Owner added "Zeller Press" and is adding "Zeller Pr" from search
    When the Owner types "Zeller Press Fly" and then "Zeller Pr" in the Name field
    Then "Already have it?" offered nothing for "Zeller Press Fly"
    And "Already have it?" offers "Zeller Press"

  @nominal @component
  Scenario: Saving still works while "Already have it?" shows a match
    Given the Owner added "Zeller Press" and is adding "Zeller Pr" from search
    When the Owner picks the primary Muscle "Chest" and saves
    Then the app went to the page of "Zeller Pr"
