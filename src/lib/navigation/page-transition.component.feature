Feature: A new page that is still coming in takes only the taps the Owner means

  @violation @motion @component
  Scenario: A finger tap on Edit while a new page is still coming in opens Edit
    Given a new page that offers Edit and Delete
    When the page is coming in, and 150 ms in the Owner taps "Edit" with a finger
    Then Edit acted once
    And Delete did not act

  @violation @motion @component
  Scenario: A long press on Edit while a new page is coming in shows its tooltip, and the release acts on nothing
    Given a new page that offers Edit and Delete
    When the page is coming in, and 150 ms in the Owner holds "Edit" with a finger for 700 ms
    Then the tooltip "Edit" shows
    And Edit did not act
    And Delete did not act

  @violation @motion @component
  Scenario: A press that starts before Delete has arrived, held and released over it, acts on nothing
    Given a new page that offers Edit and Delete
    When the page is coming in, and 20 ms in the Owner holds a finger for 700 ms where "Delete" will be
    Then Edit did not act
    And Delete did not act

  @violation @motion @component
  Scenario: A finger tap on Undo while a new page is coming in runs Undo
    Given a new page that offers Edit and Delete
    When the Owner goes back to a page with an Undo offer, and 150 ms in taps "Undo" with a finger
    Then Undo ran once
    And Edit did not act
    And Delete did not act

  @violation @motion @component
  Scenario: While a page comes back, Undo takes a tap only while the Owner can see it
    Given a new page that offers Edit and Delete
    When a page starts to come back with an Undo offer
    Then "Undo" takes a tap only at moments it shows
