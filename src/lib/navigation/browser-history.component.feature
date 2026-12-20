Feature: The fake browser history in the component tests acts like the real one

  @nominal @component
  Scenario Outline: On the <adapter> history, an entry the Owner opened is new, and stays new when the app replaces it
    Given the <adapter> history, with the Owner on "/contract/opened"
    Then the entry is new, at "/contract/opened"
    When the app replaces the entry with "/contract/replaced"
    Then the entry is new, at "/contract/replaced"

    Examples:
      | adapter |
      | real    |
      | fake    |

  @nominal @component
  Scenario Outline: On the <adapter> history, going 2 back ends after popstate, on the entry 2 back
    Given the <adapter> history, with the Owner on "/contract/a", then "/contract/b", then "/contract/c"
    When the app goes 2 back
    Then a popstate came first, and the entry is at "/contract/a"

    Examples:
      | adapter |
      | real    |
      | fake    |

  @violation @component
  Scenario Outline: On the <adapter> history, going past the newest entry never ends, and the entry stays
    Given the <adapter> history, with the Owner on "/contract/a", then "/contract/b"
    Then going 1 forward has not ended after 300 ms, and the entry is at "/contract/b"

    Examples:
      | adapter |
      | real    |
      | fake    |

  @nominal @component
  Scenario Outline: On the <adapter> history, back ends on the entry before
    Given the <adapter> history, with the Owner on "/contract/a", then "/contract/b"
    When the app goes back
    Then a popstate came first, and the entry is at "/contract/a"

    Examples:
      | adapter |
      | real    |
      | fake    |
