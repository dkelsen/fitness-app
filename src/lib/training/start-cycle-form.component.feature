Feature: The form "Start a Cycle" starts a Cycle and shows it on Home, or says what is missing

  @nominal @component
  Scenario: Starting a Cycle of a Program
    Given the Programs "Push Pull Legs" and "Upper Lower", and no Cycle
    When the Owner starts a Cycle of "Upper Lower" with 3 Cycle Weeks
    Then Home shows the Cycle of "Upper Lower" with 3 Cycle Weeks and Cycle Week 1 chosen
    And the Cycle Days read "Cycle Day 1 · Next Upper 1 Exercise", "Cycle Day 2 Lower 1 Exercise", "Cycle Day 3 Upper 1 Exercise" and "Cycle Day 4 Lower 1 Exercise"

  @nominal @component
  Scenario: Choosing another Cycle Week
    Given Home with a running Cycle of "Push Pull Legs"
    When the Owner chooses Cycle Week 2
    Then the Cycle Days read "Cycle Day 1 Pull 1 Exercise", "Cycle Day 2 Legs 1 Exercise", "Cycle Day 3 Push 1 Exercise" and "Cycle Day 4 Pull 1 Exercise"

  @violation @component
  Scenario: Starting a Cycle with nothing picked
    Given the Owner is starting a Cycle, with no Program picked and no Cycle Weeks
    When the Owner tries to start the Cycle
    Then the app refuses the new Cycle with "Pick a Program" and "Enter the number of Cycle Weeks"
    And the first Program has the focus

  @violation @component
  Scenario: The Device can't save the start of a Cycle
    Given the Owner is starting a Cycle of "Upper Lower" with 6 Cycle Weeks
    And the Device can't save
    When the Owner tries to start the Cycle
    Then the app tells the Owner "Couldn't start the Cycle": "This Device could not save it. Try again."
    When the Device can save again
    And the Owner chooses to keep editing the new Cycle
    Then "Upper Lower" and 6 Cycle Weeks are still picked for the new Cycle
    When the Owner tries to start the Cycle
    Then Home shows the Cycle of "Upper Lower" with 6 Cycle Weeks and Cycle Week 1 chosen
