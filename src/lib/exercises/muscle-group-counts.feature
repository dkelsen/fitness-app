Feature: Each Muscle Group counts the Exercises whose primary Muscle is in it, leaving out Archived ones

  @nominal @domain
  Scenario: The counts go by primary Muscle and leave out Archived Exercises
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
    When the Owner looks at the Muscle Groups
    Then the counts are:
      | Chest | Back | Shoulders | Arms | Legs | Core |
      | 3     | 1    | 3         | 0    | 2    | 1    |

  @limit @domain
  Scenario: With no Exercises, each of the six Muscle Groups counts zero
    Given an empty library
    When the Owner looks at the Muscle Groups
    Then the counts are:
      | Chest | Back | Shoulders | Arms | Legs | Core |
      | 0     | 0    | 0         | 0    | 0    | 0    |
