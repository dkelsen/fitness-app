Feature: A tap on a Set box opens a sheet to log, correct or clear that Set

  @limit @component
  Scenario: A Timed Exercise asks for seconds
    Given the logging page with "Plank" at 30–45 s
    When the Owner taps the box of Set 1
    Then the sheet has the fields "Weight" and "Seconds"
