# Motion and transitions

How screens and parts of a screen move. Sources: transitions <https://m3.material.io/styles/motion/transitions>, motion overview <https://m3.material.io/styles/motion/overview>, easing and duration <https://m3.material.io/styles/motion/easing-and-duration>.

Our look's motion tokens (`sheet-enter`, `full-screen-enter`, `exit`, `fade`, `reduced`) live in the `DESIGN.md` front matter and `src/lib/styles/tokens.css`. This file says which kind of motion to use.

## Which transition

1. **When a tap on an element opens more detail of the same thing (a card or row expands into its page, a FAB into a form), use a container transform: the element's shape grows into the new view.** M3 confirmed.
   > "This pattern is used to seamlessly transform an element to show more detail, like a Card expanding into a details page."

2. **When the Owner goes one level deeper or back (Programs list → Program), slide the screens horizontally with a fade.** M3 confirmed.
   > "A horizontal sliding motion indicates moving forward or backward between screens."
   > "Android uses a fade as screens slide."

3. **When the Owner moves between peers at the same level (tabs, carousel items), slide them together with no fade.** M3 confirmed.
   > "Lateral transitions use a sliding motion similar to a forward and backward pattern, but it does not use a fade or parallax effect."

4. **When the Owner changes top-level destination (a tap on the navigation bar), fade the old screen out, then fade the new one in.** M3 confirmed.
   > "The exiting screen quickly fades out and then the entering screen fades in."

5. **When a part appears inside the screen (dialog, menu, snackbar, tooltip), expand it along one axis away from the nearest edge. Use no scale and no z-axis motion.** M3 confirmed.
   > "Scale and z-axis motion is avoided since they imply elevation change, which doesn't match M3's reduced elevation model."
   > "A menu at the top of the screen expands downwards, and a snackbar at the bottom of the screen expands upwards."

6. **When a part enters from off screen, bring it from the edge where it lives: sheets and the keyboard from the bottom, a drawer from the left.** M3 confirmed.
   > "A bottom sheet and the keyboard enters from the bottom of the screen."

7. **When the device asks for reduced motion (`prefers-reduced-motion: reduce`), replace slides and scales with short fades, and turn off shape morphs.** M3 confirmed.
   > "If that setting is on, transitions should: Use subtle fades instead of intense sliding or scaling animations; Disable decorative effects like parallax or shape morphing"

## Speed and easing

8. **When you animate movement (position, size, corners), use a spatial curve. When you animate color or opacity, use an effects curve with no overshoot.** M3 confirmed (M3 Expressive springs).
   > "Effects spring tokens are used to animate properties such as color and opacity animations, where there shouldn't be any overshoot."

9. **When you need a curve on the web, use M3's spring-to-curve table. Use the standard scheme (little bounce).** M3 confirmed for the values; the scheme is **Our choice** because FitAlly is a utilitarian tool.
   > "Standard feels more functional with minimal bounce, and should be used for utilitarian products."

   | Use (M3 standard spring)                   | CSS curve                           | Duration |
   | ------------------------------------------ | ----------------------------------- | -------- |
   | Small parts, such as a switch (fast)       | `cubic-bezier(0.27, 1.06, 0.18, 1)` | 350ms    |
   | Part of the screen, such as a sheet        | `cubic-bezier(0.27, 1.06, 0.18, 1)` | 500ms    |
   | Full screen (slow spatial)                 | `cubic-bezier(0.27, 1.06, 0.18, 1)` | 750ms    |
   | Color or opacity, small part (fast)        | `cubic-bezier(0.31, 0.94, 0.34, 1)` | 150ms    |
   | Color or opacity, part of screen (default) | `cubic-bezier(0.34, 0.8, 0.34, 1)`  | 200ms    |
   | Color or opacity, full screen (slow)       | `cubic-bezier(0.34, 0.88, 0.34, 1)` | 300ms    |

10. **When a part enters, use the spatial row of the table for its size: 500ms for part of the screen (a sheet), 750ms for the full screen (a full-screen dialog, a container transform). When it leaves, make the exit shorter than the entry and let it speed up (200ms).** M3 confirmed. Every value is a token in `DESIGN.md` and `src/lib/styles/tokens.css`; add a token for new motion.

## Our choices

- **Our choice:** no skeleton loaders. See `progress-and-loading.md`.
- **Our choice:** motion shows where a layer comes from; it never decorates.
