Feature: Settings shows the account, and signing out is not a destructive action

  @nominal @component
  Scenario: Signed out, Settings shows the local account and the way to sign in
    Given the Owner is signed out
    When the Owner opens Settings
    Then "Account & sync" shows "Not signed in", "Your data stays on this Device" and "LOCAL"
    And "Account & sync" offers "Sign in with Google to sync"

  @nominal @component
  Scenario: The group titles on Settings look like the section headers of a list
    Given the Owner is signed out
    When the Owner opens Settings
    Then the group titles "Account & sync" and "About" have the accent colour and the font of a list section header

  @nominal @component
  Scenario: Sign out is not red, on Settings or in its dialog
    Given the Owner is signed in as "owner@example.com" on Settings
    And Sign out on Settings is not red
    When the Owner presses Sign out
    Then Sign out in the "Sign out?" dialog is not red

  @nominal @component
  Scenario: The Sign out dialog keeps Tab inside it
    Given the Owner is signed in as "owner@example.com" on Settings
    When the Owner presses Sign out
    Then the "Sign out?" dialog puts the focus on Cancel
    And Tab moves the focus to Sign out, then back to Cancel, and Shift+Tab back to Sign out

  @nominal @component
  Scenario Outline: The Sign out dialog closes on <way>, and the focus goes back to Sign out
    Given the Owner is signed in as "owner@example.com" on Settings
    And the Owner pressed Sign out
    When the Owner closes the dialog with <way>
    Then the "Sign out?" dialog is closed
    And Sign out has the focus

    Examples:
      | way                |
      | Esc                |
      | a tap on the scrim |
