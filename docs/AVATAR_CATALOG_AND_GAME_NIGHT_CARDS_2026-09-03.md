# Avatar framing, catalog covers, and game-night cards

The user requested adjustable uploaded avatars, cover art that fills in after a
catalog search, readable game titles, and separate social images for favorites
and owned games. They authorized merge and production deployment in this task.

## Product behavior

- Choosing an uploaded photo opens a circular framing preview. Drag or use arrow
  keys to reposition it, zoom from 1x to 3x, reset, then save a 512px square crop.
  Existing uploaded photos can be adjusted again; the original uncropped file is
  not retained, so upload the original again to recover areas outside a saved crop.
- Search results retain their title relevance and selection state while checking
  for new cover art after 3, 8, and 20 seconds, and when the window regains focus.
  This is bounded refresh, not a guarantee that upstream art is ready immediately.
- Catalog titles decode plain character references such as `&#039;`, including
  already cached titles. XML DOCTYPE/custom entity rejection remains in place.
- Share profile previews the exact PNG that will download, at 1080 x 1350 pixels.
  “Games I love” uses favorite status; “Games I can bring” uses owned status.
  Each includes up to six games, with pinned games first, avatar, display name,
  covers when available, invitation copy, and a small profile QR.
- A private owner's exported image omits its profile URL and QR. The preview
  explicitly shows what will be exported. Visitors can only export the viewed
  profile's public favorites, never their own private library or an owned list.
- Empty collections cannot be downloaded. Missing images fall back to title
  tiles, so an unavailable cover does not prevent the PNG download.

## Delivery and security

Avatar encoding and upload work is invalidated when its account component
unmounts. The API fetch verifies that the actual session matches the account that
selected the photo before attaching its token. Server image normalization and
metadata removal remain authoritative.

The end-to-end journey also exposed a navigation race after permanent deletion.
Intentional sign-out now uses the existing landing-page helper and tells the
protected session boundary not to start a competing sign-in redirect. Private
content is still unmounted immediately when authentication is cleared.

The same-origin catalog cover endpoint reads only the cached image URL for a
validated BGG ID. It accepts HTTPS `cf.geekdo-images.com` raster images, rejects
redirects and caller-supplied URLs, limits responses to 2 MiB, and bounds the
upstream fetch to six seconds. It does not download BGG XML or use an admin key
in browser code.

The thin Worker continues to enqueue detail jobs. A separate hourly GitHub
workflow processes only catalog detail jobs: at most four batches of twelve,
with a hard 45-second standalone-process deadline and a two-minute job timeout.
Unfinished leases are recovered by the existing 15-minute SQL lease expiry. It
does not run account deletion or general maintenance. The existing daily
maintenance workflow is unchanged. GitHub-hosted minutes remain subject to the
private repository's included allowance; no billing setting or paid service is
enabled by this change. Newly requested art may take a scheduled run to arrive.

Avatar, settings, and MFA copy are scoped to their consumers to avoid duplicating
all messages across every static browser bundle. The existing Worker and static
asset size/reserve gates are unchanged.

## Verification and operations

Regression tests cover crop geometry and encoding cancellation, mismatched
account tokens, indexed 202 title display with bounded retries, libraries larger
than 50 games, cover refresh without reordering, public/owner collection
separation, repeated collection clicks, modal reopening, entity decoding, and
cover URL/type/size restrictions. Existing Supabase browser coverage exercises
framing and both PNG downloads; existing public-profile coverage exercises the
visitor download.

Release evidence and sample images are kept under the ignored local directory
`output/releases/avatar-covers-invites-20260903/`. Sample cards use illustrative
game selections and a preset avatar; they are not the user's saved profile.

No database migration is required. Production is Supabase project
`zdmoirbonaweohfihgxh`; the main workspace's linked CLI project is the inactive
Preview project and must not be treated as production. Deploy only a clean,
verified source revision with the canonical production public configuration.
