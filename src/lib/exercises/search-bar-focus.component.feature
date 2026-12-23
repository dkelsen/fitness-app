Feature: A list page's search bar hides on scroll even when the search bar button has the focus

  @limit @component
  Scenario: The search bar still scrolls away when its button has the focus
    Given the Owner is on the All Exercises list page, with its rows shown
    And the Owner gives the search bar the focus
    When the Owner scrolls the page down by 800 px
    Then the search bar is out of sight under the top app bar
