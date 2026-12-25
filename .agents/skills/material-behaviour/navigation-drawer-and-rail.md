# Navigation drawer and rail

Top-level navigation on wider screens, and why a phone uses a navigation bar. Source: navigation rail <https://m3.material.io/components/navigation-rail/guidelines>. Rules 2, 3, 6 and 7 also use navigation drawer <https://m3.material.io/components/navigation-drawer/guidelines>.

For the navigation bar, see `tabs-and-navigation-bar.md`.

In a mobile-first app, a rail is unlikely. Rule 1 is the one that applies on a phone.

## Rules

1. **When the window is a phone (compact), use a navigation bar for top-level destinations. Use a rail only on tablet and desktop widths.** In a medium window with few destinations, consider a navigation bar instead of a rail.

2. **When you design new navigation, do not build a navigation drawer. Use an expanded navigation rail where a drawer would go.** Build the collapsed navigation rail, not the baseline rail, which M3 no longer recommends.

3. **When a screen shows top-level navigation, show one navigation component only.**

4. **When a collapsed rail is shown, give it 3 to 7 destinations, keep it on the leading edge in the same place on every screen, and never hide it.**

5. **When the rail expands, open it from a menu icon. It can be standard or modal. On a narrow layout, make it modal: it covers the content over a scrim.**

6. **When a modal expanded rail (or modal drawer) is open, close it on a choice, a scrim tap, a swipe toward its edge, and Back. Of the rails, only the modal expanded one has predictive back.**

7. **When you list destinations, put the most used at the top and group related ones.**

8. **When the user changes destination, use the top-level fade transition.** See `motion-and-transitions.md`.
