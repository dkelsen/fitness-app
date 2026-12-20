Feature: The app asks the browser once to keep the data, and says whether it keeps it

  @nominal @domain
  Scenario Outline: On first launch the app asks the browser once, and says whether it keeps the data: <browser>
    Given a browser that <browser> to keep the data
    When the app launches for the first time
    Then the app says the browser keeps the data: <kept>
    And the app asked the browser 1 time

    Examples:
      | browser | kept |
      | agrees  | yes  |
      | refuses | no   |

  @limit @domain
  Scenario: On later launches the app does not ask again, and still says the browser refused
    Given a browser that refuses to keep the data
    And the app launched for the first time
    When the app launches twice more
    Then each time the app says the browser keeps the data: no
    And the app asked the browser 1 time

  @limit @domain
  Scenario: The app does not ask when the browser already keeps the data
    Given a browser that already keeps the data
    When the app launches for the first time
    Then the app says the browser keeps the data: yes
    And the app asked the browser 0 times

  @limit @domain
  Scenario Outline: The app says nothing when the browser has no way to ask: <browser>
    Given a browser with <browser>
    When the app launches for the first time
    Then the app says nothing about keeping the data

    Examples:
      | browser                          |
      | no storage manager               |
      | a storage manager that can't ask |
