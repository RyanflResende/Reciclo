<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->
- The MVP lives in a single route (src/routes/index.tsx) with screen state; pure business rules (matching, scoring, routes, date formats) live in src/lib/reciclo.ts, and every read/write goes through the database layer in src/lib/reciclo-data.ts (React Query + the generated client) — no browser storage.
- Multi-step writes (starting a negotiation, advancing a stage, clearing a profile's data) run as database functions so the steps cannot half-apply.
- The data-driven UI is gated behind useHydrated() so the server render and the first client paint show the same screen; without it the client's empty query cache hydrates over server HTML and React rebuilds the tree.
- High-contrast mode is a `.hc` class on <html> that overrides the theme variables in src/styles.css; components keep using theme tokens so the mode covers them automatically.
- Structural elements in src/routes/index.tsx carry explicit Portuguese ids/classes (e.g. #menu-lateral, .menu-botao-ativo, #tela-<screen>) alongside Tailwind utilities; keep this naming on new elements — it is a course requirement for readability in DevTools.
