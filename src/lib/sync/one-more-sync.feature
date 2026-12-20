Feature: A change made during a sync goes out in one more sync after it, however many syncs are asked for meanwhile

  @limit @domain
  Scenario: Three syncs asked for during a running sync make one more request, with the change made meanwhile
    Given the app runs on a Device
    And the Owner asks for a sync, and the server holds back its answer
    When the Owner names "Bench" "made during a sync", asks for a sync 3 times, and the server answers
    Then the server has 3 requests
    And request 3 sent the values "made during a sync"
