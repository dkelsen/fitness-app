Feature: Search finds names whose words start with the typed words, with abbreviations and one typo, best first

  @nominal @domain
  Scenario Outline: Every typed word must start a word of the name
    Given the library holds:
      | name                         |
      | Barbell Bench Press          |
      | Dumbbell Bench Press         |
      | Incline Dumbbell Bench Press |
      | Cable Fly                    |
      | Barbell Squat                |
    When the Owner searches for "<typed>"
    Then the search finds "<found>"

    Examples:
      | typed       | found                                              |
      | cable       | Cable Fly                                          |
      | CABLE fly   | Cable Fly                                          |
      | dumb        | Dumbbell Bench Press, Incline Dumbbell Bench Press |
      | bench dumb  | Dumbbell Bench Press, Incline Dumbbell Bench Press |
      | barbell fly |                                                    |
      | nch         |                                                    |
      |             |                                                    |

  @limit @domain
  Scenario: A search of only spaces finds nothing
    Given the library holds:
      | name      |
      | Cable Fly |
    When the Owner searches for "   "
    Then the search finds ""

  @nominal @domain
  Scenario Outline: Abbreviations are expanded before matching
    Given the library holds:
      | name                           |
      | Barbell Overhead Press         |
      | Dumbbell Bench Press           |
      | Barbell Bench Press            |
      | Kettlebell Swing               |
      | Barbell Romanian Deadlift      |
      | Barbell Stiff-Leg Deadlift     |
      | Single-Arm Dumbbell Row        |
      | Single-Leg Leg Press           |
      | Sled Push                      |
      | Barbell Deadlift               |
      | Close-Grip Barbell Bench Press |
      | Bodyweight Squat               |
      | Bulgarian Split Squat          |
      | Glute-Ham Raise                |
      | Wide-Grip Lat Pulldown         |
      | Leg Press                      |
    When the Owner searches for "<typed>"
    Then the search finds "<found>"

    Examples:
      | typed     | found                                                                     |
      | db bench  | Dumbbell Bench Press                                                      |
      | bb BENCH  | Barbell Bench Press, Close-Grip Barbell Bench Press                       |
      | kb        | Kettlebell Swing                                                          |
      | ohp       | Barbell Overhead Press                                                    |
      | bb oh     | Barbell Overhead Press                                                    |
      | rdl       | Barbell Romanian Deadlift                                                 |
      | sldl      | Barbell Stiff-Leg Deadlift                                                |
      | sa db row | Single-Arm Dumbbell Row                                                   |
      | sl        | Single-Leg Leg Press                                                      |
      | sle       | Sled Push                                                                 |
      | dl        | Barbell Deadlift, Barbell Romanian Deadlift, Barbell Stiff-Leg Deadlift   |
      | bp        | Barbell Bench Press, Close-Grip Barbell Bench Press, Dumbbell Bench Press |
      | cgbp      | Close-Grip Barbell Bench Press                                            |
      | cg bench  | Close-Grip Barbell Bench Press                                            |
      | wg        | Wide-Grip Lat Pulldown                                                    |
      | bw squat  | Bodyweight Squat                                                          |
      | bss       | Bulgarian Split Squat                                                     |
      | ghr       | Glute-Ham Raise                                                           |
      | lp        | Leg Press, Single-Leg Leg Press                                           |

  @limit @domain
  Scenario Outline: One typo in a word of four letters or more still finds it
    Given the library holds:
      | name                 |
      | Dumbbell Bench Press |
      | Cable Fly            |
      | Barbell Row          |
      | Leg Curl             |
      | Leg Press            |
    When the Owner searches for "<typed>"
    Then the search finds "<found>"

    Examples:
      | typo                                          | typed          | found                |
      | two letters swapped                           | benhc          | Dumbbell Bench Press |
      | a wrong letter                                | bemch          | Dumbbell Bench Press |
      | a missing letter                              | bnch           | Dumbbell Bench Press |
      | an extra letter                               | benchh         | Dumbbell Bench Press |
      | a wrong last letter                           | cabld          | Cable Fly            |
      | a missing last letter                         | cabe           | Cable Fly            |
      | a wrong first letter                          | xable          | Cable Fly            |
      | the first two letters swapped                 | acble          | Cable Fly            |
      | the last two letters swapped                  | cabel          | Cable Fly            |
      | a missing first letter                        | able           | Cable Fly            |
      | an extra first letter                         | ccable         | Cable Fly            |
      | a typo in one word of two                     | dumbbell bemch | Dumbbell Bench Press |
      | two typos in one word                         | bmech          |                      |
      | two missing letters                           | bnh            |                      |
      | two extra letters                             | benchxx        |                      |
      | a swap far apart                              | hencb          |                      |
      | a swap and a wrong letter                     | ebnxh          |                      |
      | a typo in a 3-letter word                     | flx            |                      |
      | a missing letter in a 3-letter word           | lg             |                      |
      | a typo in a 3-letter word with a 4-letter one | rpw barbell    |                      |
      | a typo in a 4-letter word                     | cutl           | Leg Curl             |
      | a typo on a whole word, not a part of one     | dumbel         |                      |

  @nominal @domain
  Scenario: Names that start with the search come first, then word matches, then typos, A–Z in each
    Given the library holds:
      | name             |
      | Seated Leg Curl  |
      | Leg Kurl         |
      | leg Curls        |
      | Lying Leg Curl   |
      | Banded Leg Kurl  |
      | Leg Curl Machine |
      | Leg Press        |
      | Leg Curl         |
    When the Owner searches for "leg curl"
    Then the search finds "Leg Curl, Leg Curl Machine, leg Curls, Lying Leg Curl, Seated Leg Curl, Banded Leg Kurl, Leg Kurl"

  @limit @domain
  Scenario: A name starts with the search when its first words are the typed words, the last one as a prefix
    Given the library holds:
      | name               |
      | Leg Curl           |
      | Legs Curl          |
      | Leg Extension Curl |
      | Curl Leg           |
    When the Owner searches for "leg cu"
    Then the search finds "Leg Curl, Curl Leg, Leg Extension Curl, Legs Curl"

  @nominal @domain
  Scenario: Archived matches are kept apart and last, in the same order
    Given the library holds:
      | name                         | Archived |
      | Dumbbell Bench Press         | yes      |
      | Incline Dumbbell Bench Press | no       |
      | Dumbbell Bemch Press         | no       |
      | Dumbbell Curl                | no       |
      | Dumbbell Fly                 | yes      |
      | Decline Dumbbell Bench Press | yes      |
      | Barbell Bench Press          | no       |
    When the Owner searches for "db bench"
    Then the search finds "Incline Dumbbell Bench Press, Dumbbell Bemch Press"
    And the Archived matches are "Dumbbell Bench Press, Decline Dumbbell Bench Press"
