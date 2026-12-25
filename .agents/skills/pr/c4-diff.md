# C4 diff

One Mermaid `C4Component` diagram that shows the components and relations a PR adds, removes or changes. It goes in the Summary of the PR body.

## Make the diagram

1. **Choose the commits.** Head is the branch tip. Base is where the branch forked, so that later commits on `main` stay out of the diagram:

   ```bash
   git fetch origin main
   base=$(git merge-base origin/main HEAD)
   git diff --name-status "$base" HEAD
   ```

2. **Map files to components.** A component is a module with one responsibility: a Svelte page or component, a store, an API route, or a module in `src/lib/`. Group small files that work as one. Leave out tests, docs, generated code and config. Read each side with `git show <commit>:<path>`.

3. **Compare the two sides.**
   - A relation is an import, a call or a render that you can point to in the code.
   - A renamed or moved component is **changed**, not removed and added.
   - A component is also **changed** when it gains or loses a relation.
   - Draw the added, removed and changed components, plus the components they relate to directly. Stay under about 20. In a larger change, group components.

4. **Draw one diagram** that holds both sides. Removed components stay in it, in red. Put the state in the label too, so that the diagram reads without colour.

   | State     | Label prefix | Colour  |
   | --------- | ------------ | ------- |
   | Added     | `[+]`        | green   |
   | Removed   | `[-]`        | red     |
   | Changed   | `[~]`        | amber   |
   | Unchanged | none         | default |

## Example

Copy the style lines for the colours. Give each `Component` its file path as the last argument.

```mermaid
C4Component
  title Component diff: reserve stock when an order is made

  Container_Boundary(app, "Order processing") {
    Component(orderPage, "Order page", "Svelte", "src/routes/order/+page.svelte")
    Component(orders, "[~] Orders", "TS", "src/lib/orders.ts")
    Component(stock, "[+] Stock", "TS", "src/lib/stock.ts")
    Component(mailer, "[-] Mailer", "TS", "src/lib/mailer.ts")
  }

  Rel(orderPage, orders, "calls")
  Rel(orders, stock, "reserves in", "reserve()")
  Rel(orders, mailer, "notified through", "send()")

  UpdateElementStyle(stock, $bgColor="#e6ffed", $borderColor="#22863a", $fontColor="#22863a")
  UpdateRelStyle(orders, stock, $lineColor="#22863a", $textColor="#22863a")
  UpdateElementStyle(mailer, $bgColor="#ffeef0", $borderColor="#cb2431", $fontColor="#cb2431")
  UpdateRelStyle(orders, mailer, $lineColor="#cb2431", $textColor="#cb2431")
  UpdateElementStyle(orders, $bgColor="#fff5b1", $borderColor="#b08800", $fontColor="#735c0f")
```

## Keep it honest

- Draw only what you read in the code. Each component and relation has a file and a symbol behind it.
- The diagram shows structure, not order. When only the order of calls changed, use a call tree or a sequence diagram instead.
- Name a relation by what the code shows. Write "async" or "event" only when the code has that construct.
