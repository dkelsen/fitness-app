Feature: A basic dialog keeps its headline and buttons in view

  @violation @component
  Scenario: On a short screen only the text of a basic dialog scrolls
    Given a basic dialog "Sign out?" with a long text, on a screen 300 px tall
    Then the text of the dialog scrolls
    And the headline "Sign out?" is fully on the screen
    And the button "Cancel" is fully on the screen
    And the dialog box itself does not scroll
