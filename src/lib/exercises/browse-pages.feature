Feature: All and Added by you leave out Archived Exercises, and Archived holds only them

  @nominal @domain
  Scenario Outline: Each page lists its Exercises in list order
    Given the library holds:
      | name                   | primary Muscle | secondary Muscles   | Logged as     | Archived |
      | Barbell Bench Press    | chest          | triceps, front-delts | weight × reps | no       |
      | Cable Fly              | chest          |                     | weight × reps | no       |
      | Incline Dumbbell Press | upper-chest    |                     | weight × reps | no       |
      | Lat Pulldown           | lats           | biceps              | weight × reps | no       |
      | Cable Lateral Raise    | side-delts     |                     | weight × reps | no       |
      | Dumbbell Lateral Raise | side-delts     |                     | weight × reps | no       |
      | Face Pull              | rear-delts     |                     | weight × reps | no       |
      | Belt Squat             | quads          |                     | weight × reps | no       |
      | Hip Thrust             | glutes         |                     | weight × reps | no       |
      | Plank                  | abs            |                     | seconds held  | no       |
      | Old Pec Deck           | chest          |                     | weight × reps | yes      |
      | Half-synced            |                |                     | weight × reps | no       |
    When the Owner opens the <page> page
    Then the page lists <names>

    Examples:
      | page         | names                                                                                                                                                                         |
      | Added by you | "Barbell Bench Press, Belt Squat, Cable Fly, Cable Lateral Raise, Dumbbell Lateral Raise, Face Pull, Half-synced, Hip Thrust, Incline Dumbbell Press, Lat Pulldown, Plank" |
      | All          | "Barbell Bench Press, Belt Squat, Cable Fly, Cable Lateral Raise, Dumbbell Lateral Raise, Face Pull, Half-synced, Hip Thrust, Incline Dumbbell Press, Lat Pulldown, Plank" |
      | Archived     | "Old Pec Deck"                                                                                                                                                                |

  @limit @domain
  Scenario Outline: With only Archived Exercises, All and Added by you list nothing
    Given the library holds:
      | name         | primary Muscle | Archived |
      | Old Pec Deck | chest          | yes      |
      | Hack Squat   | quads          | yes      |
    When the Owner opens the <page> page
    Then the page lists <names>

    Examples:
      | page         | names                      |
      | Added by you | ""                         |
      | All          | ""                         |
      | Archived     | "Hack Squat, Old Pec Deck" |

  @limit @domain
  Scenario Outline: With no Archived Exercise, the Archived page lists nothing, so the index leaves it out
    Given the library holds:
      | name      | primary Muscle |
      | Cable Fly | chest          |
    When the Owner opens the <page> page
    Then the page lists <names>

    Examples:
      | page     | names       |
      | Archived | ""          |
      | All      | "Cable Fly" |

  @limit @domain
  Scenario Outline: With no Exercises, every page lists nothing
    Given an empty library
    When the Owner opens the <page> page
    Then the page lists ""

    Examples:
      | page         |
      | Added by you |
      | All          |
      | Archived     |
