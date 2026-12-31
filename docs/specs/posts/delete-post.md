
---
type: feature
---

# Delete a post

## Why

Users need control over the photographs and memories they publish through ClickJournal.

## Where it lives

- `packages/domain/src/posts.ts`: `deleteOwnPost`
- `packages/domain/src/visibility.ts`: shared visibility rules
- `apps/web/app/api/posts/[postId]/route.ts`: deletion API
- `apps/web/components/PostCard.tsx`: owner-only deletion interface

## Behavior

- The Delete post button appears only on posts owned by the signed-in user.
- A confirmation is required before deletion.
- Cancel closes the confirmation without modifying the post.
- Successful deletion closes the post card and refreshes the map.
- Deleted posts are excluded from My Places and Friends' Places.
- Deleted photographs cannot be retrieved through subsequent photo API requests.
- Deleted posts cannot receive new likes through normal subsequent API requests.
- The server independently verifies ownership.

## API contract

`DELETE /api/posts/:postId`

The acting user is obtained from the authenticated session.

| Status | Behavior |
|---|---|
| 200 | Post successfully soft-deleted |
| 400 | Invalid post ID |
| 401 | Authentication required |
| 404 | Post missing, already deleted or not owned by the caller |
| 500 | Unexpected server failure |

Successful responses contain `{ success: true }`.

## Data and security

Deletion sets the existing `deletedAt` field.

The database record, associated likes and photograph remain stored.
The photograph is no longer accessible through the application.

No database schema changes or additional infrastructure are required.

The ownership restriction is enforced by the backend, not solely by the interface.

## Verify

- Run `pnpm typecheck`.
- Run `pnpm test:integration`.
- Verify owner-only deletion in `tests/integration/shared-memories.test.ts`.
- Create a disposable post and open its card.
- Select Delete post, then Cancel.
- Confirm the post remains visible.
- Repeat and confirm deletion.
- Refresh the map and verify the post remains absent.
- Verify another authenticated user cannot delete the post.
- Verify photo and likes requests return 404 after deletion.

## Known limitations

- Deletion is soft deletion rather than permanent data erasure.
- Previously downloaded photographs cannot be recalled.
- Other devices must refresh to update their existing map view.
- Permanent storage cleanup and recovery tools are not implemented.

## Out of scope

- Permanent photograph erasure.
- Restoring deleted posts through the interface.
- Bulk deletion.
- Editing existing posts.
