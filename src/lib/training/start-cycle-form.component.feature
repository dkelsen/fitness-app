Feature: The form "Start a Cycle" starts a Cycle and shows it on Home, or says what is missing

  @nominal @component
  Scenario: Starting a Cycle from the menu of a Program
    Given the Programs page with "Push Pull Legs" and "Upper Lower", and no Cycle
    When the Owner starts a Cycle with 3 Cycle Weeks from the menu of "Upper Lower"
    Then Home shows the Cycle of "Upper Lower" with 3 Cycle Weeks and Cycle Week 1 chosen
    And the cards read "Cycle Day 1 · Next Upper 1 Exercise", "Cycle Day 2 Lower 1 Exercise", "Cycle Day 3 Upper 1 Exercise" and "Cycle Day 4 Lower 1 Exercise"

  @nominal @component
  Scenario: Choosing another Cycle Week
    Given Home with a running Cycle of "Push Pull Legs"
    When the Owner chooses Cycle Week 2
    Then the cards read "Cycle Day 1 Pull 1 Exercise", "Cycle Day 2 Legs 1 Exercise", "Cycle Day 3 Push 1 Exercise" and "Cycle Day 4 Pull 1 Exercise"

  @violation @component
  Scenario: Start with an empty form
    Given the form "Start a Cycle" with no Program picked and no Cycle Weeks
    When the Owner taps Start in the form
    Then the form says "Pick a Program" and "Enter the number of Cycle Weeks"
    And the first Program has the focus

  @limit @component
  Scenario: While a Cycle runs, no menu starts another one
    Given the Programs page with "Push Pull Legs" and "Upper Lower", and a running Cycle of "Push Pull Legs"
    When the Owner opens the menu of the Program "Upper Lower"
    Then the menu of the Program offers "Duplicate" and "Delete"
