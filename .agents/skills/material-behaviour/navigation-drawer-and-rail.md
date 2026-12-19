# Navigation drawer and rail

Top-level navigation on wider screens, and why a phone uses a navigation bar. Sources: navigation rail <https://m3.material.io/components/navigation-rail/guidelines>, navigation drawer <https://m3.material.io/components/navigation-drawer/guidelines>.

For the navigation bar, see `tabs-and-navigation-bar.md`.

FitAlly is mobile-first, so a rail is unlikely. Rule 1 is the one that applies on a phone.

## Rules

1. **When the window is a phone (compact), use a navigation bar for top-level destinations. Use a rail only on tablet and desktop widths.** M3 confirmed.
   > "Compact windows should always use a navigation bar."
   > "In medium windows with few destinations, consider using a navigation bar instead."

   Our five destinations (Home, Programs, Exercises, History, Settings) fit a bar: "Navigation bars provide access to three to five destinations."

2. **When you design new navigation, do not build a navigation drawer. Use an expanded navigation rail where a drawer would go.** M3 confirmed (M3 Expressive).
   > "The navigation drawer is no longer recommended. Use the expanded navigation rail instead."

   Build the collapsed navigation rail, not the baseline rail:
   > "The baseline navigation rail is no longer recommended, and should be replaced by the collapsed navigation rail."

3. **When a screen shows top-level navigation, show one navigation component only.** M3 confirmed.
   > "Avoid using two navigation components on the same screen"
   > "A navigation rail should be the only visible navigation element"

4. **When a collapsed rail is shown, give it 3 to 7 destinations, keep it on the leading edge in the same place on every screen, and never hide it.** M3 confirmed.
   > "The collapsed nav rail runs along the leading edge of the window, and should contain 3–7 navigation items. It should not be hidden."
   > "Always put the rail in the same place, even on different screens of an app"

5. **When the rail expands, open it from a menu icon. On a narrow layout, make it modal: it covers the content over a scrim.** M3 confirmed.
   > "The expanded navigation rail can be standard or modal, and should always open from a menu icon."

6. **When a modal expanded rail (or modal drawer) is open, close it on a choice, a scrim tap, a swipe toward its edge, and Back with predictive back.** M3 confirmed.
   > "Modal drawers can be dismissed by: Selecting a drawer item; Tapping the scrim; Swiping toward the drawer's anchoring edge"
   > "Predictive back only applies to the modal expanded navigation rail."

7. **When you list destinations, put the most used at the top and group related ones.** M3 confirmed.
   > "Put the most frequent destinations at the top and group related destinations together"

8. **When the Owner changes destination, use the top-level fade transition.** See `motion-and-transitions.md`.
