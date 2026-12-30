Feature: Sign out asks first, and Cancel or back keeps the Auth Session

  @nominal @component
  Scenario: Before a sign-out, the Owner is told the data stays, and Cancel is ready
    Given the Owner is signed in as "owner@example.com" on Settings
    When the Owner presses Sign out
    Then the "Sign out?" dialog says "Your data stays on this Device. It stops syncing until you sign in again."
    And the "Sign out?" dialog puts the focus on Cancel

  @nominal @component
  Scenario: Cancel on the sign-out dialog keeps the Auth Session and gives the focus back to Sign out
    Given the Owner is signed in as "owner@example.com" on Settings
    And the Owner pressed Sign out
    When the Owner presses Cancel on the "Sign out?" dialog
    Then the "Sign out?" dialog is closed
    And Sign out has the focus
    And Settings shows "owner@example.com", also when opened again
    And no sign-out request went to the server

  @nominal @component
  Scenario: Back with the sign-out dialog open closes it, and Settings stays
    Given the Owner is signed in as "owner@example.com" on Settings
    And the Owner pressed Sign out
    When the Owner goes back
    Then the "Sign out?" dialog is closed
    And Settings shows "owner@example.com", also when opened again
    And no sign-out request went to the server
