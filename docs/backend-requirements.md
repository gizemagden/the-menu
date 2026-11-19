# Backend requirements

The frontend now implements every screen in the design (`docs/design-brief.md` and
the design canvas). Several of them work only on this device because the backend
has nothing to store or serve yet. This file lists what the backend must add so
those screens become real.

Per `AGENTS.md` §4, each endpoint below must update `backend/openapi.yaml` and
`frontend/src/api.ts` in the same change. Controllers return JSON with a
`message` field on errors (400, 404, 409, 500).

## What the backend has today

- `users`: create (passwords hashed with bcrypt), `GET /users/me`.
- `auth`: login, refresh, logout under `/api/v1/auth`. A short-lived access JWT
  plus a rotating refresh token in an httpOnly cookie. Login and refresh are rate
  limited. (`/users/login` and `/users/logout` were removed.)
- `menuItems`: list, create, update (PATCH), delete. All routes require a
  session and every item is scoped to its owner. A compound unique index on
  `(owner, name, type)` rejects duplicates.

## Where the frontend is waiting

Everything marked **local** lives in `localStorage` (`frontend/src/profile.ts`,
key `the-menu:profile`) and is lost on another device or browser.

| Frontend feature | Today | Needs |
|---|---|---|
| Business name, accent, onboarded flag | local | 1. Business profile |
| Menu theme and customisations (`ThemeConfig`) | local | 1. Business profile, 3. Themes |
| Recently used themes | local | 3. Themes |
| Public menu (what customers see) | owner-only preview at `/preview` | 2. Public menu |
| QR card | placeholder box | 2. Public menu |
| Share image | static card | 2. Public menu |
| Settings: change email or password | text says "not available yet" | 6. Account |
| Forgot password | no screen | 6. Account |
| Bulk delete | one request per item | 4. Bulk delete |
| Undo after delete | client-side 6 second timer | 5. Soft delete |
| 409 on item save | editor shows a warning | 7. Item conflicts |
| Session on page load | done: restored via `POST /auth/refresh` | 6. Account (done) |

## 1. Business profile (high priority)

One business per user for now. Store it on the user or in a new
`business.model.js`.

Fields:

| Field | Type | Notes |
|---|---|---|
| `name` | string | Required, 1 to 80 characters. Shown as the menu heading. |
| `slug` | string | Unique, lowercase, `a-z0-9-`. Used in the public URL. Generated from `name` if missing. |
| `accent` | string or null | Hex colour for the dashboard. |
| `onboarded` | boolean | Replaces the local flag. |
| `theme` | object | See section 3. |

Endpoints:

- `GET /api/v1/business`: the signed-in user's business, or 404 before onboarding.
- `PUT /api/v1/business`: create or replace. 400 on validation errors, 409 if the slug is taken.
- `PATCH /api/v1/business`: partial update (Settings page edits one field at a time).

The frontend then drops `readProfile`/`saveProfile` for these fields and reads
them through `frontend/src/api.ts`.

## 2. Public menu (high priority)

Customers must see a menu without logging in.

- `GET /api/v1/public/menus/:slug` (no auth). Returns:
  ```json
  {
    "business": { "name": "Olive & Ember", "slug": "olive-ember" },
    "theme": { "key": "classic", "mode": "light", "accent": null, "font": null, "shape": null, "bg": null },
    "categories": [
      { "name": "Starters", "items": [{ "name": "", "description": "", "price": "6.50" }] }
    ]
  }
  ```
  Group items by `type` on the server so every client renders the same order.
  Return 404 for an unknown slug. Never include user ids, emails or `_id`s that
  are not needed.
- Cache headers (`Cache-Control: public, max-age=60`) and rate limiting, since this
  endpoint is open to the internet.
- A frontend route `/m/:slug` will render `ThemedMenu` from this response. That
  route is not built yet because it has no data to read.
- **QR code:** either generate it in the frontend from the public URL (no backend
  work), or add `GET /api/v1/public/menus/:slug/qr.svg`. The QR card must stay
  `#111` on white (design rule).
- **Share image:** social crawlers cannot run JavaScript, so `og:image` needs a
  server-rendered 1200 x 630 PNG: `GET /api/v1/public/menus/:slug/og.png`, plus
  `og:title` and `og:image` tags on the public page (needs server-side HTML or a
  prerender step).
- **Publish control (optional):** the design says nothing changes on the public
  menu until you publish. That needs a `publishedTheme` and `publishedAt` next to
  the draft `theme`, and `POST /api/v1/business/publish`.

## 3. Themes (medium priority)

The eight theme definitions (colours, fonts, shape, layout) live in
`frontend/src/themes.ts`. The backend only needs to store the owner's choice, not
the definitions.

`theme` object on the business:

| Field | Type | Allowed values |
|---|---|---|
| `key` | string | `classic`, `minimal`, `bold`, `editorial`, `botanical`, `noir`, `playful`, `modern` |
| `mode` | string | `light`, `dark` (Noir is dark only) |
| `accent` | string or null | Hex colour like `#8C2F1B`, or null for the theme's own |
| `font` | string or null | `elegant`, `clean`, `loud`, `editorial`, `soft`, `deco`, `friendly`, `modern`, `handwritten` |
| `shape` | string or null | `sharp`, `soft`, `round` |
| `bg` | string or null | `plain`, `texture`, `gradient` |

Validate every field against these lists and return 400 with a clear `message`
on anything else. Do not store text or background colours: the design forbids
owners editing them. The frontend generates all other colours and corrects low
contrast itself. The server must not trust that on the public page, so it only
serves the config and lets the client resolve it.

Also store `recentThemes` (up to 3 keys, newest first) if you want the gallery's
"Recently used" row to sync across devices.

Decide later whether themes need image backgrounds (design mentions "plain /
texture / gradient / image"). That needs file upload (see section 8).

## 4. Bulk delete (medium priority)

Today the page sends one `DELETE /menuItems/delete/:id` per selected item and
reports failures per item.

- `POST /api/v1/menuItems/bulk-delete` with `{ "ids": ["..."] }`.
- Response: `{ "message": "...", "deleted": ["id"], "failed": [{ "id": "...", "message": "..." }] }`.
- Limit the array (for example 100) and return 400 above that.
- Only delete items that belong to the signed-in user.

## 5. Soft delete and restore (low priority)

The undo toast works by waiting 6 seconds before sending the delete. If the tab
closes during those seconds the page sends the delete on unmount, which is
best-effort only.

For real undo: set `deletedAt` instead of removing the document, exclude deleted
items from `getMenuItems`, add `POST /menuItems/restore/:id`, and purge old rows
with a scheduled job. Then the frontend can delete immediately and call restore
on Undo.

## 6. Account and sessions (high priority)

Sessions, owner scoping and `GET /users/me` are DONE. The items below marked
OPEN are still to build.

- **DONE: real sessions.** Login issues a short-lived access JWT and a rotating
  refresh token in an httpOnly cookie. Login, refresh and logout live under
  `/api/v1/auth`; `/users/login` and `/users/logout` were removed. The
  `menuItems` routes are protected (protect `business` routes the same way when
  they are added).
- **DONE: owner scoping.** Every item has an `owner` field
  (`menuItem.model.js`), so users no longer see each other's items.
- **DONE: `GET /api/v1/users/me`.** Returns the current user or 401. The frontend
  restores the session on load via `POST /auth/refresh` and keeps the access
  token in memory only.
- **DONE:** passwords are hashed with bcrypt, and login and refresh are rate limited.
- **OPEN:** `PATCH /api/v1/users/me`: change `username` or `email` (409 if the email is taken).
- **OPEN:** `POST /api/v1/users/change-password`: `{ currentPassword, newPassword }`.
- **OPEN: forgot password** (the design has this screen; the frontend has no page yet):
  - `POST /api/v1/users/forgot-password` with `{ email }`. Always answer 200 so
    it does not reveal which emails exist. Send a one-time link by email.
  - `POST /api/v1/users/reset-password` with `{ token, password }`. Tokens expire
    (for example after 1 hour) and work once.
  - Needs an email provider and a `FRONTEND_URL` config entry (add to
    `backend/.env.example` with a placeholder only).

## 7. Item conflicts (low priority)

The editor shows a warning when an item save returns 409. Make that
deliberate:

- `POST /menuItems/create` and `PATCH /menuItems/update/:id` return 409 with
  `{ "message": "An item named “X” already exists in Y." }` when the same owner
  already has an item with the same name and category.
- `PATCH` should also return 409 when the item changed since it was loaded.
  The simplest way is an `If-Unmodified-Since` header or an `updatedAt` field in
  the request body. The frontend will send it once the backend supports it.

The compound unique index on `(owner, name, type)` is implemented, so the
name-conflict rule (first bullet) is covered. The optimistic-concurrency 409 on
`PATCH` (second bullet) is still open.

## 8. Optional data and uploads

- Item fields implied by the design: `available` (boolean), `badge` (for example
  "New"), `image` (URL). Add them to the model, `openapi.yaml` and `types.ts`
  together.
- Image upload: `POST /api/v1/uploads` (multipart), size and type limits, storage
  (disk, S3 or similar), and returned URLs. Needed for photo themes (Editorial,
  Bold, Playful use photos) and for image backgrounds.
- Categories as their own model if you want ordering and renaming. Today a
  category is just the `type` string on each item, so renaming means updating
  every item.

## 9. Suggested order

1. ~~Sessions and owner scoping (section 6)~~ done.
2. Business profile (1) and theme storage (3).
3. Public menu endpoint (2), then the `/m/:slug` frontend route.
4. Account changes and forgot password (6, the OPEN items).
5. Bulk delete (4) and the remaining item conflict (7, the `PATCH` 409).
6. Share image, publish control, soft delete, uploads (2, 5, 8).
