Feature: Tabs show one chosen view, and the Owner changes it by a tap or the arrow keys

  @nominal @component
  Scenario: A tap on a tab chooses it and shows its view
    Given "Workout Days" tabs of "Push", "Pull" and "Legs", with "Push" chosen
    When the Owner taps the tab "Pull"
    Then "Pull" is the only chosen tab
    And the view under the tabs is the view of "Pull"

  @nominal @component
  Scenario: The chosen tab shows in accent with an indicator under its label
    Given "Workout Days" tabs of "Push", "Pull" and "Legs", with "Push" chosen
    Then the tab "Push" is in accent with an accent indicator under its label
    And the tab "Pull" is muted with no indicator

  @nominal @component
  Scenario: Only the chosen tab is in the Tab order, and arrow keys move between tabs
    Given "Workout Days" tabs of "Push", "Pull" and "Legs", with "Push" chosen
    When the Owner presses Tab, then the right arrow key
    Then "Pull" is the only chosen tab
    And the tab "Pull" has the focus
    And only the tab "Pull" is in the Tab order

  @limit @component
  Scenario: The left arrow key on the first tab goes to the last tab
    Given "Workout Days" tabs of "Push", "Pull" and "Legs", with "Push" chosen
    When the Owner presses Tab, then the left arrow key
    Then "Legs" is the only chosen tab
    And the tab "Legs" has the focus

  @limit @component
  Scenario: Tabs that do not fit scroll sideways, and the chosen tab scrolls into sight
    Given "Workout Days" tabs of 12 Workout Days "Day 1" to "Day 12", with "Day 1" chosen, on a screen 360 px wide
    When the tab "Day 12" is chosen
    Then the tabs scroll sideways
    And the tab "Day 12" is fully on the screen

  @nominal @component
  Scenario: A part at the end of the tabs stays in view
    Given "Workout Days" tabs of 12 Workout Days "Day 1" to "Day 12", with "Day 1" chosen, and a button "Add Workout Day" at the end, on a screen 360 px wide
    Then the button "Add Workout Day" is fully on the screen
