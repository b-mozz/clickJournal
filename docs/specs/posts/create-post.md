---
type: feature
---

# Create a post with a photograph and location

## Why

ClickJournal allows users to document places they have visited through photographs. Creating a post adds a photograph and its associated location to the user's personal map.

## Where it lives

- `apps/web/app/create-post/page.tsx`: dedicated Create Post page.
- `apps/web/app/create-post-form.tsx`: client-side post creation form.
- `apps/web/app/api/post/route.ts`: post creation API.
- `packages/services/src/storage.ts`: photograph upload and retrieval helpers.
- `apps/web/app/map/page.tsx`: navigation to the Create Post page.
- `GET /api/posts/:postId/photo`: photograph retrieval endpoint.

## Behavior

- **Navigation.** Users can access the Create Post page from the button on their personal map.
- **Caption.** The frontend requires a non-empty caption.
- **Photograph.** Users select a JPG, PNG or WebP image. Empty files and files exceeding 5 MB are rejected.
- **Preview.** A selected photograph is displayed before submission. Temporary object URLs are revoked when no longer needed.
- **Location.** Users can enter latitude and longitude manually or request their current location using browser geolocation.
- **Location permission.** Geolocation is requested only after the user clicks the location button. Permission denial, unavailable location and timeout errors are displayed without preventing manual coordinate entry.

- **Coordinate validation.** Coordinates must be within the supported NYC map area: latitude 40.49 to 40.92 and longitude -74.26 to -73.70. Both the frontend and backend enforce these boundaries. Unsupported locations are rejected before photograph upload.
- **Visibility.** Users can select PRIVATE, FRIENDS or PUBLIC. PRIVATE is the default and is restored after successful submission. FRIENDS allows accepted friends to access the post. PUBLIC allows other authenticated users to access the post.
- **Submission.** The form sends multipart form data to the server. Submission is disabled while required fields are incomplete, a photograph is uploading or a location request is pending.
- **Success.** After successful submission, the form clears its fields and displays a confirmation message.
- **Failure.** Errors are displayed to the user, and form values are preserved for retrying.

## API contract

`POST /api/post`

Accepts `multipart/form-data` containing:

| Field | Type | Required |
|---|---|---|
| caption | string | Yes |
| photo | File | Yes |
| latitude | number represented as a string | Yes |
| longitude | number represented as a string | Yes |
| visibility | PRIVATE, FRIENDS or PUBLIC | No |

Visibility defaults to PRIVATE when omitted.

### Responses

| Status | Behavior |
|---|---|
| 201 | Post successfully created |
| 400 | Invalid input, missing photograph, unsupported image type or client-supplied blob reference |
| 401 | User not found or inactive |
| 413 | Photograph exceeds 5 MB |
| 415 | Unsupported request format |
| 500 | Unexpected server failure |

Successful responses contain the created post's ID, author ID, caption, coordinates, visibility and timestamps. Internal blob names are not returned.

Errors use the existing nested error format containing a code and message.

## Storage and security

- Photographs are uploaded through the shared storage service.
- Azure Blob Storage is used, with Azurite supporting local development.
- The attachments container is initialized when required.
- The server generates a unique post ID and constructs the photograph's storage reference.
- Client-supplied `photoBlobName` values are rejected.
- JSON-based post creation is no longer supported.
- File size and declared MIME type are validated on the server.
- Photograph retrieval follows the existing post visibility rules.

## Examples

| State or input | Expected behavior |
|---|---|
| Valid photograph, caption and coordinates | Post created successfully |
| JPG, PNG or WebP selected | Photograph preview displayed |
| Unsupported file type | Validation error displayed |
| Photograph exceeds 5 MB | Upload rejected |
| User allows location access | Coordinates populated automatically |
| User denies location access | Error displayed; manual entry remains available |
| User selects Public | Post saved with PUBLIC visibility |
| User selects Private | Post saved with PRIVATE visibility |
| Successful submission | Fields cleared and visibility reset to PRIVATE |
| JSON request containing photoBlobName | HTTP 415 |
| Multipart request containing photoBlobName | HTTP 400 |

## Verify

Run the following from the repository root:

- `pnpm test`
- `pnpm test:integration`
- `pnpm typecheck`
- `pnpm build`

Manual verification performed:

- Create a post using the frontend photograph picker.
- Retrieve the uploaded photograph through the photograph API.
- Verify uploaded photographs appear on the personal map.
- Test automatic geolocation in Chrome.
- Deny location permission and verify the error message.
- Verify PUBLIC and PRIVATE values through the API response.
- Verify JSON requests are rejected.
- Verify multipart requests containing client-supplied blob names are rejected.

## Constraints and known limitations

- The personal map displays only the current user's posts within the existing NYC bounding box.
- PUBLIC visibility does not automatically display posts on other users' personal maps.
- Post creation requires an authenticated GitHub session through Auth.js.
- Friends-only and public posts from accepted friends appear in the Friends' Places map view.
- Previously created posts outside the supported NYC area remain excluded from the map.
- File validation checks declared MIME types, not the actual image contents.
- Multipart request size limits should also be enforced before request parsing in production.
- Failed database writes after successful uploads may leave unused blobs in storage.
- Automated tests covering the new Create Post endpoint directly remain to be added.
- Cross-user access and failed-submission recovery require further verification.

## Out of scope

- Editing existing posts.
- Permanent photograph and database record deletion.
- Public post discovery beyond accepted friends.