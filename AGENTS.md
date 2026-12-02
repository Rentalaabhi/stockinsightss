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

## Application analytics
- Keep visitor tracking minimal and append-only; return aggregate reports only through a database function that verifies the caller's protected role, so raw events and reports cannot be read by visitors.
- Query the public NSE MCP feeds only from server-side handlers, with fixed endpoint URLs and validated symbol inputs, because public API routes bypass authentication.
- Keep official index-constituent retrieval in a server-only helper behind a fixed, validated index-key allowlist, so public requests cannot choose upstream URLs.
