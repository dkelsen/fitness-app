# Motion and transitions

How screens and parts of a screen move. `DESIGN.md` holds the motion tokens. This file says which kind of motion to use.

## Which transition

Source: <https://m3.material.io/styles/motion/transitions>.

1. **When a tap on an element opens more detail of the same thing (a card or row expands into its page, a FAB into a form), use a container transform: the element's shape grows into the new view.**

2. **When the user goes one level deeper or back (a list → one of its items), slide the screens horizontally with a fade.** The fade is Android's form of this transition.

3. **When the user moves between peers at the same level (tabs, carousel items), slide them together with no fade and no parallax.**

4. **When the user changes top-level destination (a tap on the navigation bar), fade the old screen out quickly, then fade the new one in.**

5. **When a part appears inside the screen (dialog, menu, snackbar, tooltip), expand it along one axis away from the nearest edge: a menu at the top expands down, a snackbar at the bottom expands up. Use no scale and no z-axis motion,** because they imply a change of elevation.

6. **When a part enters from off screen, bring it from the edge where it lives: sheets and the keyboard from the bottom, a drawer from the left.**

7. **When the device asks for reduced motion (`prefers-reduced-motion: reduce`), replace slides and scales with short, subtle fades, and turn off parallax and shape morphs.**

## Speed and easing

Sources: rules 8 and 9 <https://m3.material.io/styles/motion/overview>, rule 10 also <https://m3.material.io/styles/motion/easing-and-duration>.

8. **When you animate movement (position, size, corners), use a spatial curve. When you animate color or opacity, use an effects curve with no overshoot.** These are the M3 Expressive springs.

9. **When you need a curve on the web, use M3's spring-to-curve table. Use the standard scheme (little bounce).** The values are M3's. The scheme is **Our choice**: M3 recommends standard for utilitarian products.

   | Use (M3 standard spring)                   | CSS curve                           | Duration |
   | ------------------------------------------ | ----------------------------------- | -------- |
   | Small parts, such as a switch (fast)       | `cubic-bezier(0.27, 1.06, 0.18, 1)` | 350ms    |
   | Part of the screen, such as a sheet        | `cubic-bezier(0.27, 1.06, 0.18, 1)` | 500ms    |
   | Full screen (slow spatial)                 | `cubic-bezier(0.27, 1.06, 0.18, 1)` | 750ms    |
   | Color or opacity, small part (fast)        | `cubic-bezier(0.31, 0.94, 0.34, 1)` | 150ms    |
   | Color or opacity, part of screen (default) | `cubic-bezier(0.34, 0.8, 0.34, 1)`  | 200ms    |
   | Color or opacity, full screen (slow)       | `cubic-bezier(0.34, 0.88, 0.34, 1)` | 300ms    |

10. **When a part enters, use the spatial row of the table for its size: 500ms for part of the screen (a sheet), 750ms for the full screen (a full-screen dialog, a container transform). When it leaves, make the exit shorter than the entry and let it speed up (200ms).** Every value is a token (see `DESIGN.md`); add a token for new motion.

## Our choices

- **Our choice:** no skeleton loaders. See `progress-and-loading.md`.
- **Our choice:** motion shows where a layer comes from; it never decorates.
