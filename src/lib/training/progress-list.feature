Feature: Progress lists the Exercises with finished Sets, newest first

  @nominal @domain
  Scenario: The newest lift is first, also when it is Archived
    Given the Owner finished these Lifting Sessions:
      | Exercise      | finished    | Archived |
      | Barbell Row   | 25 December | no       |
      | Dumbbell Curl | 26 December | yes      |
      | Back Squat    | 29 December | no       |
    When the Owner opens Progress
    Then the list shows:
      | Exercise      | when       | label    |
      | Back Squat    | 2 days ago |          |
      | Dumbbell Curl | 5 days ago | Archived |
      | Barbell Row   | 6 days ago |          |

  @violation @domain
  Scenario: A Lifting Session in progress does not count
    Given the Owner logged Leg Curl 40 × 10 and did not finish the Lifting Session
    When the Owner opens Progress
    Then Leg Curl is not in the list

  @limit @domain
  Scenario: A Lifting Session finished after midnight counts for the new day
    Given a Lifting Session with Plank started on 30 December at 23:30
    And the Owner finished it on 31 December at 00:20
    When the Owner opens Progress
    Then Plank shows "Today"

  @limit @domain
  Scenario Outline: The time since the last day
    Given the Owner last did Hip Thrust on <day>
    When the Owner opens Progress
    Then Hip Thrust shows "<when>"

    Examples:
      | day         | when         |
      | 30 December | Yesterday    |
      | 18 December | 13 days ago  |
      | 17 December | 2 weeks ago  |
      | 2 November  | 8 weeks ago  |
      | 1 November  | 2 months ago |
      | 1 September | 4 months ago |
