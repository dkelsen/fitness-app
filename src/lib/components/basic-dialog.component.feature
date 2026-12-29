Feature: A basic dialog keeps its headline and buttons in view

  @violation @component
  Scenario: On a short screen only the text of a basic dialog scrolls
    Given a basic dialog "Sign out?" with a long text, on a screen 300 px tall
    Then the text of the dialog scrolls
    And the headline "Sign out?" is fully on the screen
    And the button "Cancel" is fully on the screen
    And the dialog box itself does not scroll

  @nominal @component
  Scenario: A basic dialog asks for a name in a field under its headline
    Given a basic dialog "Rename Workout Day" with a field "Name" and no text
    Then the field "Name" is between the headline "Rename Workout Day" and the buttons
    And the field "Name" has the focus
    And the dialog "Rename Workout Day" has no description

  @nominal @component
  Scenario: A basic dialog with a text and no field is described by its text
    Given a basic dialog "Sign out?" with the text "Your data stays on this Device."
    Then the dialog "Sign out?" is described by "Your data stays on this Device."
    And the dialog shows no field

  @violation @motion @component
  Scenario: A tap on a button works while a basic dialog still opens
    Given a basic dialog "Rename Workout Day" that starts to open
    When 50 ms later the Owner taps "Save" with a finger
    Then Save ran once
