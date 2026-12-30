Feature: Finishing makes the Cycle Day done, and says how many Sets are missing

  @nominal @domain
  Scenario: Finishing with all Sets logged
    Given the Lifting Session "Push" in progress on Cycle Day 1, with all its Sets logged
    When the Owner finishes
    Then Cycle Day 1 is done
    And no Lifting Session is in progress

  @limit @domain
  Scenario: The number of missing Sets
    Given the Lifting Session "Push" in progress with 3 planned Sets of "Cable Fly" and 3 of "Push-Up", and only Set 1 of "Cable Fly" logged
    When the Owner wants to finish
    Then 5 Sets are missing

  @limit @domain
  Scenario: A Set that was not logged shows as "–"
    Given the Lifting Session "Push" in progress with 3 planned Sets of "Cable Fly", and only Set 1 logged at 20 × 12
    When the Owner finishes
    Then Cycle Day 1 shows "Cable Fly" with "20 × 12", "–", "–"

  @violation @domain
  Scenario: Nothing to finish
    Given the Owner is about to log "Push", with nothing logged
    When the Owner wants to finish
    Then there is nothing to finish
