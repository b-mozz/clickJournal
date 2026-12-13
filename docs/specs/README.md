# Specs

Feature specs start from [`_template-feature.md`](_template-feature.md) and live
under `docs/specs/<domain>/<feature>.md`. Infrastructure specs start from
[`_template-infrastructure.md`](_template-infrastructure.md).

| Doc | Type | What it covers | Key ADRs |
|---|---|---|---|
| [design-system.md](design-system.md) | infrastructure | Tokens, type, and interaction rules for all web UI | — |
| [landing/landing-page.md](landing/landing-page.md) | feature | The `/` landing page with sign up / sign in | — |
| [map/my-map.md](map/my-map.md) | feature | Personal and friends' NYC maps, searchable places and responsive navigation | — |
| [posts/delete-post.md](posts/delete-post.md) | feature | Owner-only post deletion and soft-deletion behavior | — |
| [database/migrations.md](database/migrations.md) | infrastructure | The shared database migration runner and schema history | — |
| [posts/post-photo.md](posts/post-photo.md) | feature | Fetching a visible post's photo | — |
| [posts/create-post.md](posts/create-post.md) | feature | Creating posts with photo uploads, location selection and visibility controls | — |
| [posts/likes.md](posts/likes.md) | feature | Liking and unliking a visible post | — |
| [posts/like-button.md](posts/like-button.md) | feature | The like button's states, including pending and failed | — |
| [posts/likes-screen.md](posts/likes-screen.md) | feature | The posts screen with loading, empty and error states | — |
| [friends/friendship.md](friends/friendship.md) | feature | Friendship requests and relationship states | — |
| [friends/friends-ui.md](friends/friends-ui.md) | feature | Friend search and request management | — |
| [azure-deployment.md](azure-deployment.md) | infrastructure | Cloud hosting, networking, secrets and persistence | [ADR-0001](../adr/0001-containerized-azure-deployment.md) |
