Feature: A Muscle Group page lists its Exercises under their primary Muscle, in Muscle order

  @nominal @domain
  Scenario Outline: The Exercises sit under their primary Muscle, in Muscle order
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
    When the Owner opens the <group> page
    Then the page shows <muscles>

    Examples:
      | group     | muscles                                                                                    |
      | Shoulders | "side-delts: Cable Lateral Raise, Dumbbell Lateral Raise; rear-delts: Face Pull"           |
      | Chest     | "chest: Barbell Bench Press, Cable Fly; upper-chest: Incline Dumbbell Press"               |
      | Legs      | "quads: Belt Squat; glutes: Hip Thrust"                                                    |
      | Arms      | ""                                                                                         |

  @limit @domain
  Scenario: Within a Muscle, the Exercises keep the A–Z order of the list
    Given the library holds:
      | name          | primary Muscle |
      | Zercher Squat | quads          |
      | Air Squat     | quads          |
    When the Owner opens the Legs page
    Then the page shows "quads: Air Squat, Zercher Squat"
