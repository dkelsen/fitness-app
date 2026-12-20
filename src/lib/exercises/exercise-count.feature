Feature: A count of Exercises reads "1 Exercise", and any other number reads "n Exercises"

  @nominal @domain
  Scenario Outline: The count reads in the right number
    When the count is <n>
    Then it reads "<text>"

    Examples:
      | n   | text          |
      | 0   | 0 Exercises   |
      | 1   | 1 Exercise    |
      | 2   | 2 Exercises   |
      | 125 | 125 Exercises |
