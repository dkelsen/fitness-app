@shared-auth-server
Feature: An Auth Session lasts 365 days, and a use more than a day after the last renewal renews it

  @nominal @sync
  Scenario: The Auth Session lasts 365 days from sign-in
    Given the allowed email is "owner@example.com"
    When "owner@example.com" signs in with Google
    Then the Auth Session cookie has the Max-Age 31536000
    And the Auth Session ends 365 days after sign-in

  @nominal @sync
  Scenario: A use 25 hours after sign-in renews the Auth Session, a use after 23 hours does not
    Given the allowed email is "owner@example.com"
    And "owner@example.com" signs in with Google
    When the Owner uses the Auth Session 23 hours after sign-in, and then 25 hours after sign-in
    Then after 23 hours the Auth Session ends 365 days after sign-in
    And after 25 hours the Auth Session ends 365 days after that use

  @limit @sync
  Scenario: The Auth Session still holds 364 days after sign-in
    Given the allowed email is "owner@example.com"
    And "owner@example.com" signs in with Google
    When the Owner uses the Auth Session 364 days after sign-in
    Then the Auth Session still holds
