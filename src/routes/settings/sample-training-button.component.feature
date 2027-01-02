Feature: Only staging offers the sample training

  @nominal @component
  Scenario: Settings on staging
    Given the app runs on staging
    When the Owner opens Settings
    Then the page offers "Load sample training"

  @violation @component
  Scenario: Settings on production
    Given the app runs on production
    When the Owner opens Settings
    Then the page does not offer "Load sample training"
