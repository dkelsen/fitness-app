Feature: The app asks the browser once to keep the data, and says whether it keeps it

  @nominal @component
  Scenario Outline: Settings says the browser may clear the data only when the browser refuses to keep it: <browser>
    Given the app found that the browser <browser>
    When the Owner checks in Settings whether the data is safe
    Then Settings says "This Device may clear your data": <shown>

    Examples:
      | browser                  | shown |
      | refuses to keep the data | yes   |
      | keeps the data           | no    |
      | has no way to ask        | no    |
