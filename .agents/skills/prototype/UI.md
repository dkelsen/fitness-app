# UI Prototype

First settle **what goes on each screen** with rough still images. Write code only at the end, to test the user flow. This order saves time and cost.

If the question is about logic or state, use [LOGIC.md](LOGIC.md).

## 1. Make rough images

Make **three structurally different ideas**: different layout, information hierarchy or primary action. A change of colour or copy is the same idea.

- Put all three in one throwaway HTML file, next to the page it prototypes. Write the design question in a comment at the top.
- Use the app's real colours and fonts, and realistic text and numbers. Include awkward data, such as a very long name, a large number or an empty list.
- Show each idea in its realistic surroundings: the app bar, the navigation and the content around it.
- Screenshot each idea as a PNG at the size of the target phone, with Playwright's `scale: 'css'`.

Still images are enough here: leave working controls, app code, tests and design review for later. Look at the images once for overlap and cut text, and do one round of fixes.

## 2. Show the images in the chat

The main session opens each PNG with the `Read` tool, which puts the image in the chat. The user can't see a subagent's images, so a subagent returns the file paths and the main session opens them.

Share the image itself: a link doesn't replace it. Never share images through a tunnel.

Ask your questions about the images only after the user has seen them.

## 3. Repeat until the user chooses

Change the images from the user's feedback, and show them again. Feedback is often "the header from B with the list from C". This step is done when the user has chosen what is on each screen.

## 4. Build one code prototype

Build **only the chosen idea**, to test the user flow. Skip steps 4 and 5 when the images already answer the question and there is no flow to test.

- Build it on the existing route, with the app's real header, data and components. When no page can host it, make a throwaway route with `prototype` in its name.
- Keep it read-only. Point each change of data at a stub.

## 5. Review it once

Run the `design-review` skill on the code prototype. Then give the user the URL to try. If they can't reach the dev server and ask for a public link, use any free tunnel tool, such as Cloudflare Tunnel (`cloudflared`) or ngrok: check that the link opens the page and doesn't serve private files, and stop it when they are done. If the user's feedback then changes the prototype, don't review it again: run `scripts/design-review-check.sh --mark`.

## 6. Capture the answer

Capture the answer, the images and the code prototype as the [SKILL](SKILL.md) describes. When you build the real feature, write the code again, with tests and error handling.
