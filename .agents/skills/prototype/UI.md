# UI Prototype

Generate **several radically different UI variations**, in two rounds:

1. **Images.** Settle **what goes on each screen** with rough still images of the variations. The user picks one (or steals bits from each), then throws the rest away.
2. **Code.** Build only the chosen idea, to test the user flow.

Code comes last because it costs much more time and money than an image.

If the question is about logic/state rather than what something looks like, this is the wrong branch. Use [LOGIC.md](LOGIC.md).

## When this is the right shape

- "What should this page look like?"
- "I want to see a few options for this dashboard before committing."
- "Try a different layout for the settings screen."
- Any time the user would otherwise spend a day picking between three vague mockups in their head.

## Two sub-shapes: strongly prefer sub-shape A

A UI prototype is much easier to judge when it's **butting up against the rest of the app**: real header, real sidebar, real data, real density. A throwaway screen on its own is a vacuum: every variant looks fine in isolation. Default to sub-shape A whenever there's a plausible existing page to host the prototype. Only reach for sub-shape B if the prototype genuinely has no nearby home. The sub-shape applies to both rounds.

### Sub-shape A: adjustment to an existing page (preferred)

The route already exists. The images show each variant inside that page's real surroundings: the app bar, the navigation and the content around it. The code prototype is built **on the same route**: the existing data fetching, params, and auth all stay. Only the rendering changes. This is the default; pick it unless there's a specific reason not to.

If the prototype is for something that doesn't yet have a page but _would naturally live inside one_ (a new section of the dashboard, a new card on the settings screen, a new step in an existing flow), it's still sub-shape A. Draw the variants inside the host page, and mount the code prototype there.

### Sub-shape B: a new page (last resort)

Only use this when the thing being prototyped genuinely has no existing page to live inside (e.g. an entirely new top-level surface, or a flow that can't be embedded anywhere sensible).

The images show each variant with the app's shared surroundings, such as the app bar and the navigation. For the code prototype, create a **throwaway route** following whatever routing convention the project already uses. Don't invent a new top-level structure. Name it so it's obviously a prototype (e.g. include the word `prototype` in the path or filename).

Before committing to sub-shape B, sanity-check: is there really no existing page this could be embedded in? An empty route hides design problems that a populated one would expose.

## Process

### 1. State the question and pick N

Default to **3 variants**. More than 5 stops being radically different and starts being noise, so cap there.

Write down the design question and the plan, one line each, in a comment at the top of the images file:

> "What should the settings page show first? Three variants of the settings page, as still images, inside the existing `/settings` page."

This works whether the user is here to push back or not.

### 2. Round 1: generate radically different images

Draft each variant. Hold each one to:

- The page's purpose and the data it has access to.
- The app's real colours and fonts.
- Realistic text and numbers. Include awkward data, such as a very long name, a large number or an empty list.
- A clear name, e.g. `A (Sidebar layout)`.

Variants must be **structurally different**: different layout, different information hierarchy, different primary affordance, not just different colours. Three slightly-tweaked card grids isn't a UI prototype, it's wallpaper. If two drafts come out too similar, redo one with explicit "do not use a card grid" guidance.

Put all the variants in one throwaway HTML file, next to the page it prototypes. Screenshot each one as a PNG at the size of the target phone, with Playwright's `scale: 'css'`.

Still images are enough here: leave working controls, app code, tests and design review for Round 2 and later. Look at the images once for overlap and cut text, and do one round of fixes.

### 3. Show the images in the chat

The main session opens each PNG with the `Read` tool, which puts the image in the chat. The user can't see a subagent's images, so a subagent returns the file paths and the main session opens them.

Share the image itself: a link doesn't replace it. Never share images through a tunnel.

Ask your questions about the images only after the user has seen them.

### 4. Repeat until the user chooses

Change the images from the user's feedback, and show them again. The interesting feedback is usually **"I want the header from B with the sidebar from C"**, which is the actual design they want. Round 1 is done when the user has chosen what is on each screen.

### 5. Round 2: build one code prototype

Build **only the chosen idea**, to test the user flow. Skip steps 5 and 6 when the images already answer the question and there is no flow to test.

- Build it in the sub-shape above, with the app's real header, data and components.
- Keep it read-only. Point each change of data at a stub.

### 6. Review it once and hand it over

Run the `design-review` skill on the code prototype. Then give the user the URL to try. If they can't reach the dev server and ask for a public link, use any free tunnel tool, such as Cloudflare Tunnel (`cloudflared`) or ngrok: check that the link opens the page and doesn't serve private files, and stop it when they are done. If the user's feedback then changes the prototype, don't review it again: run `scripts/design-review-check.sh --mark`.

### 7. Capture the answer and clean up

Once a variant has won, capture the answer (which variant and why), then capture the prototype (the images and the code) the way the [SKILL](SKILL.md) describes. Write the real feature again from the winner, and keep the prototype out of main:

- **Sub-shape A**: build the winner into the existing page; the images file and the prototype code stay off main.
- **Sub-shape B**: give the winner a real route; drop the images file and the throwaway route from main.

The full set of variants is the primary source, so it lands on the throwaway branch, not the bin, since prototype files left in the main branch rot fast and confuse the next reader.

## Anti-patterns

- **Variants that differ only in colour or copy.** That's a tweak, not a prototype. Real variants disagree about structure.
- **Sharing too much code between variants.** A shared header is fine; a shared layout defeats the point. Each variant should be free to throw out the layout.
- **Wiring the code prototype to real mutations.** Read-only prototypes are fine. If it needs to mutate, point it at a stub: the question is "does this flow feel right", not "does the backend work".
- **Promoting the prototype directly to production.** The prototype code was written under prototype constraints (no tests, minimal error handling). Rewrite it properly when you fold it in.
