Feature: Only the Owner can sign in, and only with Google

  @violation @sync
  Scenario: Another email is refused, and gets no Auth Session and no account
    Given the allowed email is "owner@example.com"
    When "someone.else@example.com" signs in with Google
    Then the sign-in goes back with status 302 to "/settings" with the error "ACCOUNT_NOT_ALLOWED"
    And the error says "This account can't sync here"
    And the sign-in gives no Auth Session
    And there is no account for "someone.else@example.com"

  @limit @sync
  Scenario: The allowed email matches whatever its capitals
    Given the allowed email is "New.Owner@Example.com"
    When "NEW.OWNER@example.COM" signs in with Google
    Then the sign-in has no error
    And the sign-in gives an Auth Session

  @limit @sync
  Scenario: Spaces around the allowed email don't count
    Given the allowed email is "  spaced.owner@example.com\n"
    When "spaced.owner@example.com" signs in with Google
    Then the sign-in has no error
    And the sign-in gives an Auth Session

  @violation @sync
  Scenario: A former Owner gets no Auth Session once the allowed email changed
    Given "former.owner@example.com" signed in with Google and got an Auth Session while it was the allowed email
    And the allowed email is "owner@example.com"
    When "former.owner@example.com" signs in with Google
    Then the sign-in has the error "ACCOUNT_NOT_ALLOWED"
    And the sign-in gives no Auth Session

  @violation @sync
  Scenario Outline: There is no sign-in with an email and a password: <method> <path>
    Given the allowed email is "owner@example.com"
    When a Device calls <method> /api/auth<path> for "owner@example.com"
    Then the server answers 404

    Examples:
      | method | path                     |
      | POST   | /sign-up/email           |
      | POST   | /sign-in/email           |
      | POST   | /request-password-reset  |
      | POST   | /reset-password          |
      | POST   | /change-password         |
      | POST   | /verify-password         |
      | POST   | /send-verification-email |
      | GET    | /verify-email            |
      | POST   | /change-email            |

  @violation @domain
  Scenario Outline: There is no page to sign up, or to sign in with an email: <path>
    Then the app has no page at <path>

    Examples:
      | path      |
      | /sign-up  |
      | /signup   |
      | /register |
      | /sign-in  |
      | /login    |
