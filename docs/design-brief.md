# Design Brief: The Menu

> Paste sections 1–7 into the design tool. Section 8 is implementation notes for developers and AI agents, not for the designer.

## 1. Product context

**The Menu** is a SaaS for **any service or product business** to build, manage and publish a digital menu of what they offer. A "menu" is a catalog of offerings with a description and a price.

**Example businesses (design for all of them, not only restaurants):**

| Business | A "menu" is… | An "item" is… |
| --- | --- | --- |
| Restaurant / café | Food and drink menu | Margherita pizza, Flat white |
| Hair studio / barber | Service list | Cut & blow-dry, Balayage |
| Photo studio | Packages and add-ons | Portrait session, Wedding day |
| Nail / beauty / spa | Treatments | Gel manicure, 60-min massage |
| Fitness / yoga / coaching | Classes and sessions | Drop-in class, 10-session pass |
| Bakery / florist / shop | Product range | Sourdough loaf, Seasonal bouquet |
| Freelancer / consultant | Rate card | Logo design, Hourly consulting |

**Primary user:** a busy owner or manager of a small business. They are often on a phone between clients. They are not technical.

**Feel:** warm, confident, fast and professional. It should be more polished than a generic admin panel, and it must not look like it belongs to one industry. Avoid the default "blue SaaS dashboard" look. The palette, imagery and sample content should flex per business (see Theming below).

### Language rule (important)
Use **neutral terms** in the UI chrome so it works for every business:

- "Item" or "Offering" (not "dish")
- "Menu" or "Price list" (the product name stays "The Menu")
- "Category" (not "course")
- "Customers" or "visitors" (not "diners" or "guests")

Business-specific wording comes from the **business type chosen at onboarding**, which swaps labels and sample content (for example, "Dish" becomes "Service" or "Package"). Design the neutral default plus at least three variants: restaurant, hair studio, photo studio.

### Theming
Each business can choose an accent color and a logo, and pick from a few public-menu styles (for example, editorial, minimal, bold). Design tokens must make this swap easy.

## 2. Technical constraints (the design must be buildable)

- React 19, TypeScript, Tailwind utility classes only. No custom CSS files, so keep the design token-driven (colors, spacing, radii, type scale) so it maps to Tailwind.
- React Router pages. All data goes through one API layer.
- Every component needs these states: default, hover, focus, disabled, loading, error and empty.
- Mobile-first, with breakpoints for phone, tablet and desktop. Accessible: WCAG AA contrast, visible focus rings, 44px touch targets.
- Light and dark themes.

## 3. Today's data (Phase 1 designs should fit this)

- **User:** username, email, password
- **Menu item:** name, description, type (free text), price

Phase 1 screens must work with this model. Anything that needs new data is marked **(needs backend)**.

---

## 4. Priorities

### P0: Foundation (design first, everything depends on it)

1. **Design tokens:** color palette (brand, neutral, success, warning, danger), type scale (pick a distinctive display and body pairing), spacing, radii, shadows, light and dark. Include a swappable accent color.
2. **Core components** (default, hover, focus, disabled, loading, error):
   - Button (primary, secondary, ghost, danger; sizes; icon-only)
   - Input, textarea, select, price input, switch, checkbox
   - Form field wrapper (label, hint, error)
   - Badge and tag, card, divider
   - Modal, confirm dialog, drawer
   - Toast and inline alert (replaces the current ErrorBanner)
   - Dropdown menu, tabs
   - Skeleton loader, empty state, spinner
3. **App shell:** responsive navigation (sidebar on desktop, bottom bar or drawer on mobile), top bar with account menu, page header pattern (title, description, primary action).

### P1: Core flows (what the product is for)

4. **Auth screens:** login, signup, with inline validation, password visibility toggle, and server error handling. Also forgot-password **(needs backend)**.
5. **Items list (the main screen):**
   - Grid and list view toggle
   - Search, filter by category, sort by name or price
   - Item card or row: name, description preview, category badge, price, quick actions
   - Empty state for a first-time user, with a clear call to action and business-type-aware copy
   - Loading skeletons and error state
6. **Create and edit item:** drawer or modal on desktop, full screen on mobile.
   - Fields: name, description (with character counter), category (select or create), price
   - Inline validation matching the backend rules (name 3–500 chars, description 6–500)
   - Duplicate-name conflict state (the API returns 409)
   - Save, cancel, and unsaved-changes warning
7. **Delete and bulk actions:** confirm dialog, undo toast, multi-select with a bulk action bar.
8. **Dashboard / Home:** item count, count by category, recently updated items, and a "getting started" checklist for new users.

### P2: Polish and retention

9. **Menu preview:** a customer-facing view of the items, grouped by category. Show it as a phone-framed preview next to the list on desktop. This is the first glimpse of the "public menu" idea and works with current data. Show it in at least two business styles.
10. **Onboarding:** a 3-step welcome: (1) what kind of business is this, (2) name it and pick an accent color, (3) add your first items. The business type drives labels and example content.
11. **Account settings:** profile, change password, theme toggle, delete account.
12. **Global polish:** command palette (⌘K), keyboard shortcuts, 404 and error pages, offline state.

### P3: Later, requires backend work

Businesses and workspaces, multiple menus with sections, drag-and-drop ordering, photos (essential for photo studios and salons), duration and price variants (for example, "30 min / 60 min", "from £40"), add-ons and packages, dietary and allergen tags (restaurants only), booking or enquiry button, public menu URL and QR code, team roles, billing and plans, analytics, AI description helper, multi-language.

---

## 5. Deliverables per screen

For each P1 and P2 screen, provide:

- Desktop (1440), tablet (768) and mobile (390) layouts
- All states: empty, loading, error, populated, and a long-content case (a 500-character description, a very long name)
- Light and dark versions
- Annotated component usage, so it can be mapped to Tailwind and Storybook
- The key list and preview screens shown with **three sample businesses** (restaurant, hair studio, photo studio) to prove the design is not industry-specific

## 6. Content guidance

- Use realistic sample data per business, not lorem ipsum:
  - Restaurant: "Burrata with heirloom tomato", "Flat white"
  - Hair studio: "Cut & blow-dry", "Full balayage"
  - Photo studio: "Portrait session, 1 hour", "Wedding day package"
- Prices show a currency symbol and consistent formatting.
- Tone is friendly and short. Empty states encourage ("Your menu is empty. Add your first item.").

## 7. Out of scope for now

Marketing landing page, pricing page, billing UI, and anything in P3.

### Suggested prompt order for the design tool

1. P0 tokens and components as a single style guide page, including the accent-color swap.
2. App shell with the dashboard.
3. Items list, including all states, in three business variants.
4. Create/edit drawer, delete flow and bulk actions.
5. Auth screens.
6. Onboarding with business-type selection, then menu preview and settings.

---

## 8. Implementation notes (for developers and AI agents)

- **Existing pieces to restyle rather than replace:** `AppShell`, `AuthLayout`, `ErrorBanner`, `MenuMaker`, `Home`, `Login`, `Signup`. Each already has a story to update.
- **Data model today is restaurant-flavored only in wording, not in structure.** `name`, `description`, `type` and `price` already fit any business, so P1 and P2 need no schema change.
- **Neutral-language rollout:** UI strings should come from one place (for example, a labels map keyed by business type) so the wording can switch per business. Avoid hard-coding "dish" or "restaurant" in components.
- **Business type needs storing** once onboarding exists. That is a backend change (a field on the user now, or on a business model later) and would have to update `backend/openapi.yaml` and `frontend/src/api.ts` in the same change, per AGENTS.md.
- **`price` is a string and `type` is free text today.** If the design needs numeric prices, currencies or fixed categories, that is a backend change. Ask the user first.
- **Item `name` is globally unique today.** Once more than one business uses the app, two businesses could not both have "gift card". It should become unique per business or menu **(needs backend)**.
- **Backend rule from the user's memory:** ask before adding packages or tests in `backend/`.
- **Docs mismatch:** `AGENTS.md` still describes the app as being for "restaurant menu items". Update its Purpose line once the multi-business direction is confirmed.
