# Private developer analytics

## What will be added
- A **Developer analytics** page directly below Technical Scanner in Workspace, visible only to `rentalaabhi@gmail.com`.
- A private dashboard showing visits by day, popular pages, and visitor source domains, with 7-, 30-, and 90-day ranges.
- First-party page-view collection across public and signed-in pages. It records page paths, a temporary session identifier, and only an external referrer’s hostname (never the full URL or query string).
- Historical reports will begin collecting after this change; older Lovable project analytics will not be imported into the app.

## Access and implementation
- Register the existing account in a protected roles table, with database row-level security.
- Protect both the page and its analytics read function; only the designated account’s admin role can read reports.
- Accept page-view events through a validated public endpoint with insert-only permissions; aggregate privately before returning results.
- Add metadata for the new page and verify the protected route, navigation visibility, and preview build.
