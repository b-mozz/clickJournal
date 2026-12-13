
---
type: feature
---

# A user can like and unlike a post they can see

## Why

Likes allow users to react to photographs shared through
ClickJournal. Each post displays its like count and whether
the current viewer has liked it.

## Where it lives

- `packages/db/prisma/schema.prisma`: Like model.
- `packages/domain/src/likes.ts`: like state and mutations.
- `packages/domain/src/visibility.ts`: shared authorization rules.
- `apps/web/app/api/posts/[postId]/likes/route.ts`: HTTP handlers.

## Behavior

- GET returns the current user's like state and total count.
- POST records a like for the authenticated user.
- DELETE removes the authenticated user's like.
- Repeated like and unlike requests are idempotent.
- The acting user is determined by `currentUserId()`.
- Client-supplied user identities are not trusted.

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
Unauthorized operations do not modify like records.

## API contract

`GET /api/posts/:postId/likes`

`POST /api/posts/:postId/likes`

`DELETE /api/posts/:postId/likes`

Successful responses contain `{ liked, count }`.

| Status | Behavior |
|---|---|
| 200 | Like state retrieved or updated |
| 400 | Invalid post ID |
| 401 | Authentication required |
| 404 | Post missing, deleted or inaccessible |
| 500 | Unexpected server failure |

Errors use the shape `{ error: { code, message } }`.

Post IDs must be non-blank and at most 100 characters.

## Examples

| State or input | Behavior |
|---|---|
| Owner likes their PRIVATE post | 200 |
| Accepted friend likes a FRIENDS post | 200 |
| Authenticated user likes a PUBLIC post | 200 |
| Unrelated user likes a FRIENDS post | 404 |
| Another user likes a PRIVATE post | 404 |
| Another user likes a CLOSE_FRIENDS post | 404 |
| User repeats a like request | No duplicate like |
| User removes a nonexistent like | No error |
| Request targets a soft-deleted post | 404 |

## Verify

- Run `pnpm test:integration`.
- Review `tests/integration/likes.test.ts`.
- Review `tests/integration/shared-memories.test.ts`.
- Sign in with separate authenticated accounts.
- Verify liking and unliking shared posts.
- Verify inaccessible posts reject like operations.
- Verify deleted posts reject subsequent like requests.

## Constraints & decisions

- Like and unlike operations are idempotent.
- The write and returned count run in one transaction.
- Inaccessible posts return 404 rather than 403.
- Authorization is shared with photograph retrieval.
- The response contains a count, not a list of users.
- Soft deletion retains existing like records.

## Out of scope

- Like notifications.
- Listing users who liked a post.
- CLOSE_FRIENDS sharing.