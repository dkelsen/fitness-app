Feature: In a long lettered list the Owner knows which letter they are in and can scroll fast

  @nominal @component
  Scenario: Deep in the "B" Exercises, the Owner still sees which letter they are in
    Given the Owner is on the All Exercises list page
    When the Owner scrolls down to the middle of the "B" Exercises
    Then the Owner still sees that these are the "B" Exercises

  @nominal @component
  Scenario: Scrolling a long list offers fast scrolling for a short while
    Given the Owner is on the All Exercises list page
    When the Owner scrolls down to the middle of the "B" Exercises
    Then the Owner is offered fast scrolling
    And the offer of fast scrolling goes out of the way within 3 s

  @nominal @component
  Scenario: Dragging the fast-scroll thumb to the bottom scrolls to the end, and shows the letter
    Given the Owner is on the All Exercises list page
    And the Owner scrolls down to the middle of the "B" Exercises
    When the Owner drags the fast-scroll thumb to the bottom of its track
    Then the thumb shows the letter of the header under the top app bar
    And the list has scrolled to its end

  @limit @component
  Scenario: A short list has no fast-scroll thumb
    Given the Device holds the Archived Exercise "Thumb Squat"
    And the Owner opens the Archived page
    When the Owner scrolls the page
    Then no fast-scroll thumb shows
    And the page has the browser scrollbar

  @nominal @component
  Scenario: While the fast-scroll thumb shows over a row's ⋮ button, a tap on the ⋮ button still opens the row menu
    Given the Owner is on the All Exercises list page
    And the Owner scrolls down to the middle of the "B" Exercises
    When the Owner taps the ⋮ button that sits under the fast-scroll thumb
    Then the menu of that row opens

  @limit @component
  Scenario: A sideways swipe that starts on the fast-scroll thumb opens nothing
    Given the Owner is on the All Exercises list page
    And the Owner scrolls down to the middle of the "B" Exercises
    When the Owner swipes sideways from the fast-scroll thumb onto the row under it
    Then no Exercise opens and no row menu opens

  @limit @component
  Scenario: A long press on the fast-scroll thumb opens nothing
    Given the Owner is on the All Exercises list page
    And the Owner scrolls down to the middle of the "B" Exercises
    When the Owner long-presses the fast-scroll thumb over a row's ⋮ button
    Then no Exercise opens and no row menu opens

  @nominal @component
  Scenario Outline: While the Owner drags the fast-scroll thumb, its letter matches the header at the top
    Given the Owner is on the All Exercises list page
    And the Owner scrolls down to the middle of the "B" Exercises
    When the Owner drags the fast-scroll thumb <part> of the way down and holds it
    Then the thumb shows the letter of the header under the top app bar

    Examples:
      | part |
      | 0.3  |
      | 0.5  |
      | 0.7  |

  @limit @component
  Scenario: While the header slides down under the search bar, the thumb's letter follows the header
    Given the Device asks for full motion
    And the Owner is on the All Exercises list page
    And the Owner scrolls down to the middle of the "C" Exercises
    And the Owner presses and holds the fast-scroll thumb
    When the page scrolls up until the top of the "C" Exercises is 10 px under the top app bar
    Then once the header stops sliding, the thumb shows the letter of the header under the search bar

  @nominal @component
  Scenario: A tap on the fast-scroll thumb opens the ⋮ menu under it with no focus ring, as a tap on ⋮ does
    Given the Owner is on the All Exercises list page
    And the Owner scrolls down to the middle of the "B" Exercises
    When the Owner taps the ⋮ button that sits under the fast-scroll thumb
    Then the menu of that row opens with no focus ring on its first item

  @limit @component
  Scenario: When the search bar hides during a thumb drag, the thumb stays under the finger and the list does not jump
    Given the Owner is on the All Exercises list page
    And the Owner scrolls down to the middle of the "B" Exercises
    And the Owner scrolls up a little
    When the Owner drags the fast-scroll thumb down 4 px at a time, while the search bar hides
    Then at each step the thumb stayed under the finger
    And at each step the list scrolled in step with the finger
