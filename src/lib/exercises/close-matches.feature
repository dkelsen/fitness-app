Feature: "Already have it?" shows at most five close matches, as search finds them, with Archived ones last

  @nominal @domain
  Scenario Outline: "Already have it?" matches and orders as search does, with Archived matches last
    Given the library holds:
      | name                           | primary Muscle | Archived |
      | Cable Lateral Raise            | side-delts     | yes      |
      | Dumbbell Lateral Raise         | side-delts     | no       |
      | Lateral Raise Machine          | side-delts     | no       |
      | Single-Arm Cable Lateral Raise | side-delts     | no       |
      | Leaning Cable Lateral Raise    | side-delts     | no       |
      | Cable Lateral Raize            | side-delts     | no       |
      | Lu Raise                       | side-delts     | no       |
      | Cable Fly                      | chest          | no       |
    When the Owner types the name "<typed>"
    Then "Already have it?" shows "<shown>"

    Examples:
      | typed               | shown                                                                                                     |
      | cable latreal raise | Cable Lateral Raize, Leaning Cable Lateral Raise, Single-Arm Cable Lateral Raise, Cable Lateral Raise     |
      | sa cable            | Single-Arm Cable Lateral Raise                                                                            |
      | raise               | Dumbbell Lateral Raise, Lateral Raise Machine, Leaning Cable Lateral Raise, Lu Raise, Single-Arm Cable Lateral Raise |

  @limit @domain
  Scenario: "Already have it?" shows nothing for a name of only spaces
    Given the library holds:
      | name      | primary Muscle |
      | Cable Fly | chest          |
    When the Owner types the name " "
    Then "Already have it?" shows ""

  @limit @domain
  Scenario: Archived matches show when there is room
    Given the library holds:
      | name                   | primary Muscle | Archived |
      | Cable Lateral Raise    | side-delts     | yes      |
      | Dumbbell Lateral Raise | side-delts     | no       |
      | Lateral Raise Machine  | side-delts     | no       |
    When the Owner types the name "raise"
    Then "Already have it?" shows "Dumbbell Lateral Raise, Lateral Raise Machine, Cable Lateral Raise"

  @nominal @domain
  Scenario: An Archived match is tagged Archived, and the others with their primary Muscle
    Given the library holds:
      | name                   | primary Muscle | Archived |
      | Cable Lateral Raise    | side-delts     | yes      |
      | Dumbbell Lateral Raise | side-delts     | no       |
      | Lateral Raise Machine  |                | no       |
    When the Owner types the name "lateral"
    Then "Already have it?" shows:
      | name                   | tag        |
      | Lateral Raise Machine  |            |
      | Dumbbell Lateral Raise | Side delts |
      | Cable Lateral Raise    | Archived   |
