Feature: "Already have it?" shows at most five close matches, as search finds them, with Archived ones last

  @nominal @component
  Scenario: Adding a close name offers the Exercise the Owner already has
    Given the Owner added "Zeller Press" and is adding "Zeller Pr" from search
    Then the Owner is offered "Zeller Press" as an Exercise they already have

  @nominal @component
  Scenario: Choosing an offered Exercise opens it instead of adding
    Given the Owner added "Zeller Press" and is adding "Zeller Pr" from search
    When the Owner chooses the offered Exercise "Zeller Press"
    Then the Owner is not adding an Exercise
    And the app went to the page of "Zeller Press"

  @limit @component
  Scenario: The match goes when the name no longer matches, and comes back
    Given the Owner added "Zeller Press" and is adding "Zeller Pr" from search
    When the Owner renames the new Exercise to "Zeller Press Fly" and then to "Zeller Pr"
    Then no Exercise was offered for the name "Zeller Press Fly"
    And the Owner is offered "Zeller Press" as an Exercise they already have

  @nominal @component
  Scenario: The Owner can still add the new Exercise while offered one they have
    Given the Owner added "Zeller Press" and is adding "Zeller Pr" from search
    When the Owner picks the primary Muscle "Chest" and saves
    Then the app went to the page of "Zeller Pr"
