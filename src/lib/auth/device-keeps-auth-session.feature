Feature: A Device keeps its Auth Session until the server says the Owner is signed out

  @nominal @domain
  Scenario: The Device forgets the Owner when the server says signed out
    Given the Owner signed in on this Device as "owner@example.com"
    When the server says the Owner is signed out
    Then this Device is signed out
    And after a restart this Device is still signed out

  @limit @domain
  Scenario: The Device stays signed in when it can't reach the server
    Given the Owner signed in on this Device as "owner@example.com"
    When this Device can't reach the server
    Then this Device is signed in as "owner@example.com"
    And after a restart this Device is still signed in as "owner@example.com"

  @nominal @domain
  Scenario: The Device forgets the Owner when the server says the Auth Session is not valid
    Given the Owner signed in on this Device as "owner@example.com"
    When the server answers with error 401
    Then this Device is signed out
    And after a restart this Device is still signed out

  @limit @domain
  Scenario: The Device stays signed in when the server answers with an error
    Given the Owner signed in on this Device as "owner@example.com"
    When the server answers with error 500
    Then this Device is signed in as "owner@example.com"
    And after a restart this Device is still signed in as "owner@example.com"

  @nominal @domain
  Scenario: The Device learns the Owner's email from the server
    Given the Owner never signed in on this Device
    When the server says the Owner is signed in as "owner@example.com"
    Then this Device is signed in as "owner@example.com"
    And after a restart this Device is still signed in as "owner@example.com"
