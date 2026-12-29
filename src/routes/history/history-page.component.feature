Feature: Until History is built, its page says that Lifting Sessions are saved

  @limit @component
  Scenario: After the first finished Lifting Session
    Given one finished Lifting Session
    When the Owner opens History
    Then the page says "Your Lifting Sessions are saved. You can't see them here yet."
