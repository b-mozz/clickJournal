---
type: feature
---

# Friends Interface

## Overview

Extends the existing friendship backend with an authenticated, responsive user interface integrated into My Map.

## Features

- Search active users by display name or username.
- Send friend requests.
- View incoming and outgoing requests.
- Accept or decline incoming requests.
- Display accepted friends.
- Persist friendship information across browser refreshes and authentication sessions.
- Exclude declined and blocked relationships from user discovery.
- Responsive Friends panel with mutually exclusive map panels.

## Implementation

- `packages/domain/src/friendships.ts`
- `apps/web/app/api/users/search/route.ts`
- `apps/web/app/api/friendships/route.ts`
- `apps/web/components/FriendsPanel.tsx`
- `apps/web/components/MyMap.tsx`
- `tests/integration/friendships.test.ts`

## Security

- User discovery and friendship listing require authentication.
- Search results exclude the current user and inactive users.
- Search results do not expose email addresses, password hashes or OAuth credentials.
- Friendship information is scoped to the authenticated user.
- Existing friend request authorization rules remain unchanged.
- Search results are limited to 20 users.

## Testing

- 20 friendship integration tests passed.
- 47 total integration tests passed.
- 13 unit tests passed.
- All nine workspace TypeScript checks passed.
- Verified search, send, accept and decline operations using synthetic local users and a real authenticated GitHub account.
- Verified friendship persistence across sign-out and sign-in.
- Verified HTTP 401 responses for unauthenticated discovery and friendship listing.
- Visually verified desktop and iPhone 16 emulated layouts.

## Limitations

- Incoming requests are refreshed manually.
- Friend discovery, requests and acceptance have been
  verified using two authenticated accounts on Azure staging.
- Shared photograph access is implemented separately in
  the Friends' Places map feature.
- Cross-account shared memories and privacy verification
  remain pending.
- Notifications, unfriending and blocking controls remain outside scope.
- Concurrent opposite-direction requests remain an existing backend limitation.

No new dependencies or database migrations were required.