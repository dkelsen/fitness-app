Feature: Settings shows the account, and signing out is not a destructive action

  @nominal @component
  Scenario: Signed out, Settings shows the local account and the way to sign in
    Given the Owner is signed out
    When the Owner opens Settings
    Then "Account & sync" shows "Not signed in", "Your data stays on this device" and "LOCAL"
    And "Account & sync" offers "Sign in with Google to sync"

  @nominal @component
  Scenario: Sign out is not red, on Settings or in its dialog
    Given the Owner is signed in as "owner@example.com"
    And the Owner opens Settings
    Then Sign out on Settings is not red
    When the Owner presses Sign out on Settings
    Then Sign out in the "Sign out?" dialog is not red

  @nominal @component
  Scenario: The Sign out dialog takes the focus and keeps Tab inside it
    Given the Owner is signed in as "owner@example.com"
    And the Owner opens Settings
    When the Owner presses Sign out on Settings
    Then the "Sign out?" dialog has the focus and says "Your data stays on this device."
    And Tab moves the focus to Cancel, then Sign out, then back to Cancel
