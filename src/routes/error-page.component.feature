Feature: A page that can't show says why, and offers a way on

  @violation @component
  Scenario: An unknown URL says "Nothing here" and offers the way Home, with no retry
    When the Owner opens a page that ends in error 404
    Then the page names the problem "Nothing here"
    And the page says "This page doesn't exist."
    And the page offers "Go to Home" and not "Try again"

  @violation @component
  Scenario: Any other error says "Something went wrong" and offers to try again or go Home
    When the Owner opens a page that ends in error 500
    Then the page names the problem "Something went wrong"
    And the page says "This page couldn't load."
    And the page does not show "Nothing here"
    And the page offers "Try again" and "Go to Home"

  @nominal @component
  Scenario: Try again on an error page loads the same page again
    Given the Owner is on a page that ended in error 500
    When the Owner tries again
    Then the browser loads the same page again

  @nominal @component
  Scenario: Opened at an unknown URL, Go to Home lands on Home, and Back then leaves the app
    Given the Owner came from elsewhere and opened the app at "/no-such-page", which ends in error 404
    When the Owner chooses to go Home
    Then the app is on "/"
    And after Back again the Owner has left the app
