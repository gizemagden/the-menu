# Design Ideas: what could make The Menu a real SaaS

> Saved so nothing gets forgotten. This was the first brainstorm and was written with restaurants in mind. The product is now meant for **any business** (hair studios, photo studios and so on), so read "menu" as "price list or service catalog" and "diners" as "customers". The prioritized, business-neutral plan lives in [`design-brief.md`](./design-brief.md).

## Current state (when this was written)

The app has signup/login, a shell, a Home page and a single MenuMaker page. The data model is flat: a `MenuItem` is `name`, `description`, `type` and `price`, and it isn't scoped to a business or user.

## Biggest gap: the product model

Right now it's a CRUD list, not a SaaS. Three ideas would change that most, and designing them early makes every screen feel real:

1. **Businesses / workspaces.** A user owns or joins one or more businesses, and menu items belong to a business.
2. **Menus, not just items.** A business has several menus (for a restaurant: Dinner, Brunch, Drinks, Seasonal), each with sections (Starters, Mains…) that contain items.
3. **A public menu.** A shareable page like `/m/your-business` with a QR code. This gives the product an outcome, so it's more than a back office.

## Designs to ask for

### Core screens

- Onboarding: create a business, set its logo, colors and type, and add the first items, with a progress checklist.
- Dashboard: item count, menus published, views and scans, recently edited items, and "needs attention" items (no photo, no description).
- Menu builder: drag-and-drop sections and items, inline edit, and a live preview pane beside the editor.
- Item editor: photo, description, price, dietary tags, allergens, availability toggle, and modifiers or sizes.
- Public menu viewer in mobile-first layouts, with a few themes.
- QR code and share page: download a print-ready PDF, copy the link, and see scan stats.
- Settings: profile, business, team members, billing, and a danger zone.

### Essential SaaS screens

- Pricing and plans page, upgrade modal, and a usage-limit state ("8/10 items on Free").
- Team and roles (Owner, Editor, Viewer) with invite flow.
- Marketing landing page, since `Home.tsx` is currently just an in-app page.
- Forgot password, email verification, and account deletion.

## Components to ask for

**New**

- Data table with search, filters, sort, bulk select and pagination
- Modal, drawer, confirm dialog, toast, dropdown menu, tabs
- Form primitives (input, select, textarea, switch, tag input, price input) with error states
- Image uploader with crop
- Empty states, skeleton loaders, stat cards, badges and status pills
- Command palette (⌘K), breadcrumbs, sidebar with business switcher
- Stepper and checklist, drag handle and reorder list

**Existing, to redesign:** AppShell (add sidebar and top bar), AuthLayout, ErrorBanner (as part of a toast and alert system), and MenuMaker, which would become the builder.

## Things that would really stand out

- **AI menu helper:** generate descriptions from a name, suggest prices, translate the menu, or import a menu by photographing a paper one. This fits well with a Claude-powered product.
- **Multi-language menus** with a language switcher on the public page.
- **Allergen and dietary filters** for customers (vegan, gluten-free), shown as icon chips. Restaurant-specific.
- **Availability scheduling:** hide Brunch after 3pm, mark an item "86'd" with one tap.
- **Analytics:** most-viewed items, scan trends, and peak hours.
- **Versioning:** draft vs published, plus "undo last publish".
- **Print export:** PDF menu templates.
- **Dark mode** and a design tokens page in Storybook.

## Things the design should account for

- **Price** is currently a lowercase `String`. The designs will want a currency and a numeric value, so plan a model change.
- **Item `name` is globally unique**, so two businesses couldn't both have "margherita". That should be unique per menu.
- **`type`** is free text. A design with sections or categories implies a proper model.
- Any backend change must update `openapi.yaml` and `api.ts` together, per AGENTS.md. Ask the user before adding packages or tests in `backend/`.

## Suggested order of design requests

1. Design system foundations: colors, type, spacing and the core components above.
2. App shell and dashboard.
3. Menu builder and item editor, the heart of the product.
4. Public menu and QR sharing.
5. Onboarding, then settings, team and billing.
6. Landing and pricing pages.

## Open question

Which direction first: independent cafés, or multi-location chains? (Now broadened to any service business, so the question becomes which type of business to design the first polished example for.)
