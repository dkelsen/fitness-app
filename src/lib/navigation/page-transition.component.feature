Feature: A page change fades the old page out before the new page fades in

  @nominal @motion @component
  Scenario Outline: Going <way>, the old page has faded out before the new page starts to fade in
    Given a page in the shell
    When the page changes going <way>
    Then the old page has faded out before the new page starts to fade in
    And the new page's motions ran to their end

    Examples:
      | way     |
      | forward |
      | back    |
      | fade    |

  @violation @motion @component
  Scenario Outline: Going <way>, the new page moves smoothly from <start> px to its place
    Given a page in the shell
    When the page starts to change going <way>
    Then the new page moves from <start> px towards 0 px with no jump

    Examples:
      | way     | start |
      | forward | 30    |
      | back    | -30   |

  @violation @motion @component
  Scenario: A finger tap on Edit 150 ms after a new page starts to slide in opens Edit
    Given a new page with Edit and Delete in its app bar
    When the page slides in going forward, and 150 ms in the Owner taps "Edit" with a finger
    Then Edit acted once
    And Delete did not act

  @violation @motion @component
  Scenario: A long press on Edit while the new page slides in shows its tooltip, and the release acts on nothing
    Given a new page with Edit and Delete in its app bar
    When the page slides in going forward, and 150 ms in the Owner holds "Edit" with a finger for 700 ms
    Then the tooltip "Edit" shows
    And Edit did not act
    And Delete did not act

  @violation @motion @component
  Scenario: While a new page slides in, the app is no wider than the screen
    Given a new page with Edit and Delete in its app bar
    When the page starts to change going forward
    Then the app is no wider than the screen

  @violation @motion @component
  Scenario: A press that starts where a sliding-in page is not yet, held and released over Delete, acts on nothing
    Given a new page with Edit and Delete in its app bar
    When the page slides in going forward, and 20 ms in the Owner holds a finger for 700 ms where "Delete" will be
    Then Edit did not act
    And Delete did not act

  @violation @motion @component
  Scenario: A finger tap on the snackbar's Undo 150 ms after a new page starts to slide in runs Undo
    Given a new page with Edit and Delete in its app bar
    When the page slides in going back with a snackbar with Undo, and 150 ms in the Owner taps "Undo" with a finger
    Then Undo ran once
    And Edit did not act
    And Delete did not act

  @violation @motion @component
  Scenario Outline: Going <way>, the new page's FAB moves with its page from <start> px to its place
    Given a new page with a FAB
    When the page starts to change going <way>
    Then the FAB moves with the new page from <start> px towards 0 px

    Examples:
      | way     | start |
      | forward | 30    |
      | back    | -30   |

  @violation @motion @component
  Scenario: Going back, the new page's snackbar takes a tap on Undo only while it shows
    Given a new page with Edit and Delete in its app bar
    When the page starts to change going back with a snackbar with Undo
    Then "Undo" takes a tap only at moments it shows

  @violation @motion @component
  Scenario Outline: Going <way>, the new page's snackbar moves with its page from <start> px to its place
    Given a new page with Edit and Delete in its app bar
    When the page starts to change going <way> with a snackbar with Undo
    Then the snackbar moves with the new page from <start> px towards 0 px

    Examples:
      | way     | start |
      | forward | 30    |
      | back    | -30   |

  @violation @motion @component
  Scenario: A page change under a closing full-screen dialog fades the whole old screen out, and the new page shows at once under it
    Given a page in the shell under a closing full-screen dialog
    When the page changes to the saved Exercise's page
    Then the whole old screen fades out as one picture, so the bottom navigation bar does not show over the dialog
    And the new page shows at once under it, with no fade-in of its own
