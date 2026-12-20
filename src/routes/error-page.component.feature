Feature: A page that can't show says why, on the layout of the top-level pages

  @violation @component
  Scenario: An unknown URL says "Nothing here", laid out like the Programs page, with Go to Home and no Try again
    Given the Owner saw the title of the Programs page
    When the Owner opens a page that ends in error 404
    Then the page title is "Nothing here", in the place and font of the Programs title
    And the page says "This page doesn't exist."
    And the page offers "Go to Home" and not "Try again"

  @violation @component
  Scenario: Any other error says "Something went wrong", laid out like the Programs page
    Given the Owner saw the title of the Programs page
    When the Owner opens a page that ends in error 500
    Then the page title is "Something went wrong", in the place and font of the Programs title
    And the page says "This page couldn't load."
    And the page does not show "Nothing here"
    And the page offers "Try again" and "Go to Home"

  @nominal @component
  Scenario: Try again on an error page loads the same page again
    Given the Owner is on a page that ended in error 500
    When the Owner presses Try again
    Then the browser loads the same page again
