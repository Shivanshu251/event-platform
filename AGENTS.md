<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Registration happens only through the `register_for_event` RPC (atomic seat checks + server-side form validation); never insert registrations from the client.
- `registered_count` columns are guarded by triggers; only the RPC (via `utsav.rpc` setting) may change them.
- One `EventPageRenderer` renders both preview and public `/event/$slug` pages; page layout lives in `events.page_config`, form in `events.form_fields`.
- Images go to the private `media` bucket (public buckets are blocked) and are stored as long-lived signed URLs; uploads go under `<user id>/` (or `signup/` before an account exists).
- Admin access is the `admin` row in `user_roles` checked with `has_role`, not `organizations.role`.
- Dashboard pages read with the browser Supabase client under RLS inside the `_authenticated` (ssr:false) layout.
