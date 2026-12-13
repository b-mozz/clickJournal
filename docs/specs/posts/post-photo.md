
---
type: feature
---

# A user can fetch the photo of a post they can see

## Why

Photographs are stored in blob storage rather than directly
in the database. ClickJournal provides an authenticated
endpoint for retrieving photographs.

## Where it lives

- `packages/domain/src/visibility.ts`: shared authorization.
- `packages/domain/src/posts.ts`: `getVisiblePhotoBlobName`.
- `apps/web/app/api/posts/[postId]/photo/route.ts`: HTTP handler.
- `packages/services/src/storage.ts`: blob retrieval.

## Behavior

`GET /api/posts/:postId/photo`

Successful responses contain the original photograph bytes,
stored Content-Type and the following cache header:

`Cache-Control: private, no-store`

The acting user is determined by `currentUserId()`.

## Authorization

A post must not be soft-deleted, its author must be active,
and at least one of these conditions must be satisfied:

- The authenticated viewer owns the post.
- The post has PUBLIC visibility.
- The post has FRIENDS visibility and the viewer has an
  accepted friendship with its author.

PRIVATE and CLOSE_FRIENDS posts remain accessible only
to their owner.

Unknown, deleted or inaccessible posts return HTTP 404.
Missing photograph blobs also return HTTP 404.

Internal blob names are never returned to the client.

## API contract

| Status | Behavior |
|---|---|
| 200 | Photograph successfully retrieved |
| 400 | Invalid post ID |
| 401 | Authentication required |
| 404 | Post inaccessible, deleted, missing or blob missing |
| 500 | Unexpected server failure |

Errors use the shape `{ error: { code, message } }`.

Post IDs must be non-blank and at most 100 characters.

## Examples

| State or input | Behavior |
|---|---|
| Owner requests their own photograph | 200 |
| Accepted friend requests a FRIENDS photograph | 200 |
| Authenticated user requests a PUBLIC photograph | 200 |
| Unrelated user requests a FRIENDS photograph | 404 |
| Another user requests a PRIVATE photograph | 404 |
| Another user requests a CLOSE_FRIENDS photograph | 404 |
| User requests a deleted post's photograph | 404 |
| Photograph blob is missing | 404 |

## Verify

- Run `pnpm test:integration`.
- Review `tests/integration/map-posts.test.ts`.
- Review `tests/integration/shared-memories.test.ts`.
- Verify photograph retrieval using authenticated accounts.
- Verify private photographs are inaccessible to other users.
- Verify FRIENDS photographs require an accepted friendship.
- Verify deleted photographs cannot be retrieved through
  subsequent API requests.

## Constraints & decisions

- Photographs are limited to 5 MB.
- The endpoint serves the original photograph.
- Private, no-store caching prevents normal HTTP cache reuse
  of authenticated photograph responses.
- The storage container does not allow anonymous blob access.
- Previously downloaded photographs cannot be recalled.
- Soft deletion does not permanently remove the stored blob.

## Out of scope

- Photograph resizing and thumbnail generation.
- Signed storage URLs and CDN delivery.
- Permanent photograph deletion.
- Photograph uploading, documented in
  [create-post.md](create-post.md).