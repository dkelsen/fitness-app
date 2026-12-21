Feature: A page change fades the old page out before the new page fades in

  @nominal @motion @component
  Scenario Outline: Going <way>, the old page has faded out before the new page starts to fade in
    Given a page in the shell
    When the page changes going <way>
    Then the old page has faded out before the new page starts to fade in

    Examples:
      | way     |
      | forward |
      | back    |
      | fade    |
