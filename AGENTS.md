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

- Keep the reusable game identity as inline SVG in the game UI and its matching standalone SVG as the favicon, so the mark stays crisp at every size.
- Level bonus codes live in src/lib/bonus.ts (checksum-signed, stored in localStorage) so other games can verify them without a backend.
