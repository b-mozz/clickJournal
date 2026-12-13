---
type: feature
---

# My Places and Friends' Places map

## Why

Each pin is a place you went and photographed. As you go out, the map fills
up, which is the reward for the landing page's "Get out there." Tapping a pin
brings back the photo you took there.

The My Places list provides another way to discover and revisit photographs,
especially when multiple posts share the same location or their pins overlap.

## Where it lives

- `packages/domain/src/posts.ts`: `listMyMapPosts`, `listFriendsMapPosts` and `deleteOwnPost`
- `apps/web/app/map/page.tsx`: the `/map` route (a server component)
- `apps/web/components/MyMap.tsx`: the map itself (a client component), floating
  header, Create Post navigation and My Places interaction state
- `apps/web/components/PlacesList.tsx`: searchable list of the user's map posts
- `apps/web/components/PostCard.tsx`: the card a pin or list entry opens
- `apps/web/app/maplibre-worker.mjs/route.ts`: serves MapLibre's web worker
- Photo bytes come from `GET /api/posts/:postId/photo`
  ([posts/post-photo.md](../posts/post-photo.md)). The card's like control is
  `LikeButton` ([posts/like-button.md](../posts/like-button.md)).
- Post creation is documented in
  [posts/create-post.md](../posts/create-post.md).

## Behavior

- **My Places.** The default map view displays the signed-in user's own posts, regardless of visibility, excluding soft-deleted posts.
- **Friends' Places.** Displays PUBLIC and FRIENDS posts belonging to active users with an accepted friendship with the signed-in user. PRIVATE and CLOSE_FRIENDS posts are excluded. Posts belonging to unrelated users are not displayed.
- **Map switcher.** Users can switch between My Places and Friends' Places. The pins, places counter, searchable list and empty state update to reflect the selected view.
- **Shared post cards.** Friends' post cards display the author's name and whether the post is Public or Friends only.
- **Post deletion.** Only the owner sees the Delete post control. Deletion requires confirmation and is authorized independently by the server. Successful deletion closes the card and refreshes the map. See [delete-post.md](../posts/delete-post.md).
- **Responsive navigation.** Mobile layouts use compact icon controls, a separate map switcher, repositioned zoom controls and bottom action buttons. The searchable places list remains available.
- **Where.** Both views display only posts inside the supported NYC bounding box: longitude -74.26 to -73.70 and latitude 40.49 to 40.92.
- **How many.** Each view contains at most 500 posts, ordered newest first.
- **Data path.** Both collections are loaded on the server. Map data contains post IDs, captions, coordinates, creation dates and ownership information. Friends' posts additionally contain the author's display name and visibility. Internal blob names are never sent to the browser.
- **The map.** It fills the viewport (`100svh`) with a MapLibre GL map on
  the OpenFreeMap `positron` base style, repainted in the ClickJournal map
  palette ([design-system.md](../design-system.md#map)) by
  `apps/web/components/map-theme.ts`. The map looks the same in light and
  dark mode. Before location is shared, panning is limited to the NYC box.
  The map first fits all the pins, or the whole box when there are none.
  When location is shared, the map removes that limit and centers on the
  current location. The street grid and street names stay hidden below zoom
  15.

- **Header pill.** A responsive glass navigation pill contains the ClickJournal camera logo and wordmark, places counter, Friends control and Sign out control. Selecting the places counter opens the searchable list for the active map view.
- **Create Post navigation.** A floating Create post button links to `/create-post`. On mobile, it sits near the bottom-right corner, opposite the compact location control. Floating controls are hidden while a list, Friends panel or PostCard is open.

- **My Places list.** Selecting the places counter opens a scrollable
  frosted-glass panel containing the user's existing map posts.
  - Each entry displays a photograph thumbnail, caption and formatted
    creation date.
  - Posts retain the newest-first ordering provided by the server.
  - Users can search by caption or formatted date. Search is
    case-insensitive and filters the existing posts in the browser.
  - Posts without captions display "Untitled place".
  - Missing photographs display a fallback camera icon.
  - An empty collection displays "No places yet. Get out there!"
  - A search without results displays "No matching places found."
  - Selecting an entry closes the list, moves and zooms the map to the
    selected coordinates, and opens the corresponding PostCard.
  - Posts are selected using their unique IDs, allowing individual
    photographs at overlapping coordinates to be opened.
  - The list appears as a bottom sheet below 768px and a side panel
    from 768px up.
  - The list can be closed using its close button, the places counter
    or Esc.
  - Closing the list returns keyboard focus to the places counter.
  - Selecting a map pin closes the list before opening its PostCard.
- **Location sharing.** On opening `/map`, a dialog asks whether the user
  wants to share their location, with "Yes" and "No" actions. "No" does not
  request browser location permission. "Yes" starts browser geolocation
  tracking and displays a current-location marker; the map recenters on the
  first fix and can be recentered with "Center on me". Tracking continues
  only while the map is open and can be stopped with "Stop sharing".
  Coordinates from live map tracking stay in the browser and are neither
  saved nor sent to the server. Map tile requests reveal the displayed area
  to OpenFreeMap and AWS, the map's tile providers. The user can reopen the
  prompt after declining or stopping. Browser denial, unavailable location,
  timeout, and unsupported geolocation are reported without exposing raw
  errors.
  - Location controls are hidden while the My Places list or PostCard is
    open to prevent overlapping interface elements.
  - Hiding the controls does not stop an active location tracking session.
  - Selecting a post from My Places prevents a pending first location fix
    from automatically overriding the selected map position.
- **Pins.** Each pin is a 44×44px `<button>` holding a 40px square photo
  frame. The frame shows the post's photo from
  `GET /api/posts/:postId/photo`, loaded lazily. If the photo fails, the
  frame shows an ice tile with a camera mark. The accessible name is "Post
  from {date}". Pins are in the tab order. Click, Enter or Space opens that
  post's card. The frame grows 1.25× on hover or focus and 1.5× while its
  card is open, and the open pin sits above its neighbors. The button
  itself never moves.
- **Card.** It is a frosted-glass panel
  ([design-system.md](../design-system.md#glass)) showing the photo, the
  caption if there is one, the date, and `LikeButton`. It is a bottom sheet
  below 768px and a side panel from 768px up. Only one card is open at a
  time, so opening another pin replaces it.
  - The card can be opened directly from a map pin or from the My Places
    list.
  - The panel has a maximum height of 65svh and scrollable content.
  - The photograph container is limited to 35svh or 320px, whichever is
    smaller. The photograph retains its proportions using `object-cover`.
  - On desktop, the card is positioned below the floating header.
  - The close button has a contrasting background for visibility against
    photographs.
  - If the photo request fails, the card shows a "Photo unavailable"
    placeholder. Caption, date and likes still render.
  - Close with the close button or Esc. Focus returns to the pin that
    opened the card, or to the places counter when the card was opened
    through My Places.
  - The Create Post button and location controls remain hidden while
    the card is open.
- **Empty state.** With zero posts, a centered message reads "No places
  yet. Get out there." The places counter displays "0 places", and the
  Create Post button remains available.
- **Failure.** If the posts query throws, the page shows the Next.js error
  page. No raw error text reaches the client.

## Examples

| State / input | Behavior |
|---|---|
| Demo user has 3 posts in Manhattan | 3 photo-frame pins, map fitted to them |
| Another user has a `PUBLIC` post in Brooklyn | Not on the demo user's map or My Places list |
| A post at lat 34.05, lng −118.24 (LA) | Not in the response |
| A soft-deleted post | Not in the response |
| User has 600 NYC posts | The 500 newest are pinned and available in My Places |
| User has no posts | Empty-state text, the map of NYC, "0 places" in the pill and Create Post navigation |
| User clicks the places counter | My Places list opens |
| User searches by caption or date | Matching posts are displayed |
| Search has no matches | "No matching places found." |
| User selects a My Places entry | List closes, map moves to the selected location and PostCard opens |
| Multiple posts have identical coordinates | Each post can be opened individually through My Places |
| User opens a PostCard | Create Post button and location controls are hidden |
| User closes the PostCard | Create Post button and location controls reappear |
| User declines location access | Browser permission is not requested; the map remains NYC-bounded |
| User accepts location access | Browser tracking starts, a location marker appears, and the map recenters |
| User location is outside NYC | The marker is visible and the map can move outside the NYC box |
| User stops sharing | Tracking ends and the location marker disappears |
| Browser denies location access | Tracking ends and a permission guidance message appears |
| A post whose blob is missing | Its pin and list thumbnail display a camera placeholder. Its card shows "Photo unavailable", caption, date and like button |
| A post with a photo | Its pin shows that photo in a white square frame |
| User opens the map on an iPhone | My Places and PostCard appear as responsive bottom sheets |
| Tab from page load after dismissing location dialog | The ClickJournal link and places counter precede the map and pins |
| Tab to a pin, Enter, then Esc | Card opens, then closes. Focus is back on that pin |
| Select a list entry, then Esc | Card closes and focus returns to the places counter |
| Drag the map toward New Jersey | Stops at the NYC box edge before location sharing |
| Zoom from 12 to 15 | No street grid until 15. Buildings fade in from 13 |

### Shared memories verification

- Sign in using two separate authenticated GitHub accounts.
- Establish an accepted friendship between the accounts.
- Create PRIVATE, FRIENDS and PUBLIC test posts.
- Verify that each owner can access all their own posts.
- Verify that the accepted friend sees only FRIENDS and PUBLIC posts.
- Verify photograph retrieval and likes on shared posts.
- Verify that private posts cannot be accessed by the other account.
- Verify that unrelated users cannot access FRIENDS posts.
- Verify that switching map views updates the searchable list.
- Verify that only the owner can delete a post.
- Refresh both accounts after deletion and verify that the deleted post is absent.
- Verify location sharing, stopping location tracking and sign-out on mobile.


### Automated checks

Run the following commands from the repository root:

- `pnpm test`
- `pnpm test:integration` (`tests/integration/map-posts.test.ts`)
- `pnpm typecheck`
- `pnpm build`

### Map and location verification

- Run `pnpm dev`, then `pnpm db:seed` when seed data is needed, and open
  `http://localhost:3000/map`. The seeded demo posts show as pins in NYC.
- Keyboard-only pass: Tab reaches the pins, Enter opens a card, Esc closes
  it and focus returns.
- Location pass: choose "No" and verify no browser permission prompt; reopen
  sharing, choose "Yes", allow browser permission, verify the marker and
  map recenter; choose "Stop sharing" and verify the marker disappears.
- Check at 375px and 1440px wide, in light and dark mode.

### My Places verification

- Select the places counter and verify that the list opens.
- Verify photograph thumbnails, captions and dates are displayed.
- Search for a post by caption or formatted date.
- Verify the no-results message when searching for an unmatched caption.
- Select a list entry and verify that the map navigates to its location
  and opens the corresponding PostCard.
- Select posts with identical coordinates and verify that each individual
  photograph can be opened.
- Verify that the list and PostCard are not displayed simultaneously.
- Verify that missing photographs display fallback placeholders.
- Verify close buttons, Esc behavior and keyboard focus restoration.
- Verify the existing like functionality.
- Verify that the Create Post button and location controls disappear
  while panels are open and reappear when they close.
- Check that the list and PostCard are usable on desktop and iPhone.

### Cross-device verification

- Run the application locally on a Mac.
- Connect an iPhone to the same trusted local network and open the
  application's network address in Safari.
- Open the Create Post page and select a photograph using the native
  iPhone camera option.
- Add a caption, coordinates and visibility, then submit the post.
- Refresh the map on both devices.
- Open My Places and select the newly created photograph.
- Verify that the corresponding PostCard displays the uploaded photograph
  on both devices.


### Latest local verification results

- Unit tests: 13/13 passed.
- Integration tests: 68/68 passed, including 21 shared memories tests.
- TypeScript: all nine packages passed.
- Production build: successful.
- Owner post deletion verified locally.
- Compact mobile navigation visually verified in iPhone 16 emulation.
- Cross-account shared memories testing remains pending.
- Dedicated automated UI tests remain follow-up work.


## Constraints & decisions

- Own posts only, because the map is a personal journal of where you've
  been. Friends' and public posts would need the Friendship model and
  their own spec.
- My Places reuses the existing map pin data and photograph retrieval
  endpoint. No additional database migrations, API endpoints or dependencies
  are required.
- My Places searches only the posts included in the current map response,
  subject to the existing NYC bounds and 500-post limit.
- Pins are DOM markers, not a WebGL symbol layer, so they can take
  keyboard focus and hold an `<img>`. The 500 cap keeps that fast.
- Pin frames and My Places thumbnails load the original photo, up to
  5 MB each, shrunk in CSS. `loading="lazy"` limits image loading,
  and the card reuses the same photo URL. A thumbnail endpoint is
  the fix if this gets heavy. See Out of scope. Clustering is the change
  to make if the cap ever has to rise.
- Explicit image dimensions and viewport-based panel heights are used
  to improve the mobile layout. The underlying mobile CSS sizing issue
  has not been fully investigated.
- Tiles come from OpenFreeMap: free, no API key, vector tiles. This adds
  one npm dependency, `maplibre-gl`. The browser fetches tiles from
  `tiles.openfreemap.org`. When location is active, requests reveal the
  displayed area to OpenFreeMap, but do not carry precise geolocation
  coordinates.
- MapLibre's worker is served same-origin from `/maplibre-worker.mjs`, read
  from the installed `maplibre-gl` package, and set with `setWorkerUrl`.
  MapLibre's default lookup, next to its own script, breaks once Next
  bundles the library. Reading the worker from the package keeps it
  version-matched, with no copy checked into `public/`.
- MapLibre places a marker by writing `transform` on the marker element,
  so the pin button must never set `transform` itself. Any visual change
  goes on the inner dot. Scaling the button made pins jump on hover.
- Elevation relief comes from AWS Terrain Tiles, fetched by the browser
  from `s3.amazonaws.com/elevation-tiles-prod` and credited in the map
  attribution. It's a second tile host besides OpenFreeMap. When location
  is active, requests also reveal the displayed area to AWS.
- The box is a rough rectangle, so it includes slivers of NJ and Nassau.
  Matching borough boundaries exactly isn't worth the complexity.
- Browser geolocation requires a secure context (HTTPS or localhost).
  Precise coordinates from live map tracking are not sent to ClickJournal
  or stored; map tile requests reveal the displayed area to the tile
  providers.
- Coordinates explicitly selected during post creation are saved with
  the post, as documented in
  [posts/create-post.md](../posts/create-post.md).
- Background tracking and location history are not part of this feature.

## Known limitations

- Selected map pins may be partially obscured by an open PostCard depending
  on viewport dimensions. Responsive map camera offsets remain a possible
  improvement.
- Mobile geolocation may be unavailable when accessing the local application
  over HTTP. Manual coordinate entry remains available during post creation.
- Local cross-device access currently uses the development identity stub.
  Real user identity and session-based access require authentication
  integration. The development server should not be exposed publicly.
- Other devices must refresh the map to retrieve newly created posts.
  Real-time synchronization is not implemented.
- Dedicated automated UI tests for My Places search, selection, keyboard
  navigation and responsive behavior remain to be added.

## Out of scope

- Creating posts and uploading photos are documented separately in
  [posts/create-post.md](../posts/create-post.md).
- Friends' and public pins, and clustering.
- Redirects between `/` and `/map` based on sign-in. These belong to
  the authentication feature.
- Dedicated photo thumbnail generation and image resizing
  ([posts/post-photo.md](../posts/post-photo.md) serves the original).
- Persisting, sharing, or tracking live location after `/map` closes.
- Interactive map-based location selection during post creation.
- Real-time synchronization between devices.
- Native mobile application distribution and PWA installation configuration.