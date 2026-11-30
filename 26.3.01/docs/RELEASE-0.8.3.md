# Yrell Kanban 0.8.3 — UI polish

- Quick filters, including My work, now have text only. No checkmark or hidden icon slot. Both states use identical padding, font weight and border width, with centered labels and theme-based active foreground/background. `aria-pressed` and keyboard focus remain.
- During qualification requests quick-filter colors remain stable while input is disabled; the board remains inert as in 0.8.2. No changes to native queries, RLS, selection, or persistence.
- Group the count and loading indicator so the count sits at the right edge (unless read-only status follows it). The hidden loading label reserves space to the left.
- Static card titles no longer underline on hover. Clickable titles retain the link affordance. Designer filter preview matches the runtime shape and alignment.
- Reuse the latest same-SDK existing library lockfile from 0.8.2, then 0.8.1, then 0.8.0. No lockfile bundled and no frozen resolution guarantee.
- No changes to app or storage definitions, saved board format, data adapters, or deployment security. Both SDK targets retain prior build hotfixes.

## Acceptance
Run both SDK builds. In Helix verify short and long quick filter labels, active/inactive contrast and keyboard focus, pending/success/failure of native filters, read-only titles, mobile toolbar wrapping, and prior 0.8.2 behavior. Back up before deploying. Offline structural tests and a standalone browser fixture do not establish actual Angular or Helix rendering or server security. See [0.8.2](RELEASE-0.8.2.md) for earlier acceptance gates.
