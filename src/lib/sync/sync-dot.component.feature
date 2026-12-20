Feature: The navigation bar shows a dot when changes wait and sync needs the Owner

  @nominal @component
  Scenario: Signed out with an Exercise added, the navigation bar on Home shows the dot on Settings only
    Given the Owner is signed out, and adds the Exercise "Waits in the outbox"
    When the Owner is on the Home page
    Then the navigation bar names Settings "Settings, changes can't sync"
    And no other destination in the navigation bar says changes can't sync
    And pressing Settings goes to the Settings page, where the navigation bar names it "Settings"
    And going back names it "Settings, changes can't sync" again

  @limit @component
  Scenario: Signed out with an Exercise added, on Settings the dot shows on the line that explains it and not in the navigation bar
    Given the Owner is signed out, and adds the Exercise "Explained on Settings"
    When the Owner is on the Settings page
    Then the line that counts the changes waiting shows the dot
    And the page shows 1 dot
    And the navigation bar names Settings "Settings"

  @limit @component
  Scenario: Signed out with no change waiting, the navigation bar on Home shows no dot
    Given the Owner is signed out, and no change waits on this Device
    When the Owner is on the Home page
    Then the navigation bar names Settings "Settings"
    And no destination in the navigation bar says changes can't sync
