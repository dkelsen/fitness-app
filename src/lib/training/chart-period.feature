Feature: A period counts back from the last Set, not from today

  @nominal @domain
  Scenario Outline: A lift the Owner stopped doing still has a chart
    Given the Owner did Leg Press on 10 July 2025, and on 5 January, 2 March, 19 May and 19 July 2026
    When the Owner chooses "<period>"
    Then the chart shows <days>

    Examples:
      | period   | days                                              |
      | 3 months | 19 May, 19 July                                   |
      | 6 months | 2 March, 19 May, 19 July                          |
      | 1 year   | 5 January, 2 March, 19 May, 19 July               |
      | All      | 10 July 2025, 5 January, 2 March, 19 May, 19 July |

  @limit @domain
  Scenario: The first day after a long break is alone in "3 months"
    Given the Owner did Leg Press on 10 July and 29 December
    When the Owner chooses "3 months"
    Then the chart shows only 29 December

  @limit @domain
  Scenario: The day exactly 3 months before still counts
    Given the Owner did Leg Press on 18 April, 19 April and 19 July
    When the Owner chooses "3 months"
    Then the chart shows 19 April and 19 July
