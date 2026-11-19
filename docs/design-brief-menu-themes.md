# Design Brief: Menu Themes (customizing how a menu looks)

> Paste sections 1–9 into the design tool. Section 10 is implementation notes for developers and AI agents, not for the designer.
> Companion to [`design-brief.md`](./design-brief.md), which covers the app itself. This brief covers the **customer-facing menu** and how business owners style it.

## 1. What we're designing

Business owners (restaurants, hair studios, photo studios, any service or product business) need their public menu to look like **their brand**. This brief covers the experience of choosing and adjusting that look.

**Core principle: themes, not individual settings.** Users do not pick a background, then a text color, then a heading font, one by one. They choose a **whole look** (a theme) that bundles background, colors, fonts, shapes and layout style, and they adjust it with a **few high-level controls** that restyle everything coherently. It should be impossible to end up with unreadable or clashing combinations.

**Audience:** a non-designer owner on a phone or laptop, who wants a good-looking menu in under two minutes.
**Success feels like:** "I picked one and it already looked like us."

## 2. What a theme contains

A theme is one package. Designers define each of these per theme, and users never edit them individually:

| Part | Examples |
| --- | --- |
| Background | Solid, soft gradient, paper texture, subtle pattern, photo-friendly overlay |
| Color set | Page background, surface (cards), text, muted text, accent, price color, divider |
| Font pairing | One heading font and one body font, chosen to work together |
| Shape | Corner radius (sharp, soft, pill), border and shadow style |
| Layout style | List, two-column grid, cards with photos, compact text-only |
| Details | Category header style, price alignment, dotted leaders, badge style |

## 3. Theme library (design at least 8)

Each theme must look excellent with **both** photo-heavy and text-only menus, and in light and dark variants where it makes sense.

| Theme name (working) | Mood | Works well for |
| --- | --- | --- |
| Classic | Serif headings, cream paper, dotted price leaders | Restaurants, bakeries |
| Minimal | White space, thin type, one accent | Salons, studios, consultants |
| Bold | Heavy type, saturated blocks, high contrast | Cafés, bars, street food |
| Editorial | Big magazine headings, image-led | Photo studios, boutiques |
| Botanical | Soft greens, rounded shapes, airy | Spas, florists, wellness |
| Noir | Dark background, gold or neon accent | Barbers, cocktail bars, tattoo studios |
| Playful | Bright colors, rounded display font, stickers | Kids' businesses, ice cream, classes |
| Modern Tech | Clean sans, cool neutrals, subtle cards | Coaches, freelancers, agencies |

Each theme needs a **thumbnail** that shows a mini menu in that style, so users choose by sight, not by name.

## 4. The customization model

Three levels, from simplest to most flexible. Design all three and make level 1 the obvious default.

**Level 1: Pick a theme.** One tap applies the whole look. This is all most users need.

**Level 2: Adjust the whole theme with a few controls.** Each control changes the entire theme coherently, not one element:
- **Accent color:** a color picker with curated swatches plus a custom option. The system regenerates tints, hover states and the price and badge colors, and it keeps text readable automatically.
- **Mood or contrast:** a simple Light / Dark / Auto switch, or "Soft / Standard / Bold".
- **Font personality:** a few named pairings (for example, "Elegant", "Friendly", "Modern", "Handwritten") instead of a font list. Show the pairing in its own typeface.
- **Background style:** a handful of options per theme (for example, plain, textured, gradient, image) and a "your own image" upload with an automatic readability overlay.
- **Shape:** sharp / soft / round.

**Level 3: Brand kit (optional, later).** Upload a logo, and the system suggests a matching theme and accent color by sampling the logo. Save and reuse across menus.

**Guardrails (important, design them visibly):**
- Text and background contrast is checked automatically. If a choice would be unreadable, the system adjusts it and shows a small, friendly note ("We darkened the text so it stays readable").
- No raw hex fields for text and background individually. Custom color means accent only.
- "Reset to theme defaults" is always one click away.

## 5. Core screens to design

### 5.1 Theme studio (the main screen)
- **Layout:** a controls panel beside a **large live preview** of the real menu. On desktop this is a side-by-side split. On mobile the preview sits on top and the controls are in a bottom sheet.
- Theme gallery at the top of the panel (thumbnail grid), then the Level 2 controls below.
- The preview updates instantly as the user changes anything. Include a smooth, short transition between themes.
- Preview toggle: **phone / tablet / desktop** and **light / dark**.
- Actions: Save, Publish, Reset, and Undo / Redo.
- States: loading the preview, no items yet (show sample items so the theme can still be judged), unsaved changes, saved, publishing, and error.

### 5.2 Theme gallery (browse and compare)
- Full-screen grid of themes, filterable by mood and business type ("Suggested for hair studios").
- Hover or tap to preview the user's own menu items in a theme before applying it.
- A "Current theme" marker and a "Recently used" row.

### 5.3 Customization controls (component set)
- Theme card (default, hover, selected, loading)
- Accent color picker with swatches, custom color, and contrast indicator
- Font pairing selector (each option rendered in its own fonts, with a short sample line)
- Background style selector, including image upload, crop and overlay-strength slider
- Segmented controls (light / dark, shape), and a "reset" button
- Contrast warning and auto-fix message (inline, non-blocking)

### 5.4 The public menu in every theme (the real product)
For each theme, design the customer-facing menu at **390px mobile first**, then tablet and desktop:
- Header: logo, business name, optional tagline and category navigation (sticky chips or tabs)
- Category sections with their heading style
- Item row and item card, with and without a photo
- Price treatment, badges (for example, "New", "Popular", "Vegan"), and an unavailable state
- Footer: opening hours, address, contact and social links, and "Made with The Menu"
- Show it with **three businesses**: a restaurant, a hair studio and a photo studio, to prove each theme isn't tied to one industry.

### 5.5 Onboarding step
- During onboarding, after choosing the business type, show **3 suggested themes** for that type and pick one. Add "I'll decide later".

### 5.6 Print and share consistency
- QR code card and printable menu (A4 and A5) that **inherit the chosen theme**, including a black-and-white fallback.
- Social share preview image (Open Graph) in the theme's style.

## 6. Interaction and motion
- Switching themes is instant, with a soft cross-fade of about 200ms. Respect "reduce motion".
- Controls apply live. There's no "Apply" step for previewing, only Save for committing.
- Undo and redo for the last several changes.
- First-time hint on the studio: "Pick a look, then make it yours."

## 7. Accessibility and quality rules
- Every theme and every accent color combination must meet **WCAG AA** contrast for body text and prices. Designers should document the accent color rules that guarantee this.
- Fonts must have readable fallbacks and render acceptably before custom fonts load. Provide Latin-extended support for names with accents.
- Support right-to-left and long-word languages in at least one theme.
- All controls are keyboard-operable with visible focus.
- Menus must stay fast on poor mobile connections. Limit each theme to two font families and a small number of weights.

## 8. States checklist
For the studio and the public menu, show:
empty menu · long names and 500-character descriptions · items with and without photos · many categories (15+) · very few items (2–3) · unavailable items · slow loading · font loading failure · image upload failure · unsaved changes · published and draft.

## 9. Deliverables
1. Theme anatomy diagram (the parts in section 2).
2. 8 themes, each as a design-token sheet (colors, fonts, shapes) plus the public menu at mobile, tablet and desktop, in light and dark where relevant.
3. Theme studio at desktop, tablet and mobile, with all states.
4. Theme gallery and customization components (section 5.3), with every state.
5. Public menu for 3 businesses × at least 3 themes.
6. Onboarding theme-picker step.
7. Printable menu, QR card and share image for two themes.
8. A short rules page: how accent color generates the rest of the palette, and how contrast is auto-corrected.

### Suggested prompt order for the design tool
1. Theme anatomy and the token structure.
2. Two contrasting themes (Classic and Noir) end to end, as the proof of concept.
3. The theme studio with live preview.
4. The remaining six themes.
5. Gallery, onboarding picker, and print and share.

## Out of scope for now
Per-element styling, custom CSS, a custom font upload, animated backgrounds, a theme marketplace, and designing the app's own (admin) theme. The app chrome keeps its own design from `design-brief.md`.

---

## 10. Implementation notes (for developers and AI agents)

- **Theme = a set of design tokens.** Represent a theme as a typed object in `frontend/src/types.ts` (colors, font pairing id, radius, layout style, background settings). The public menu and the studio preview both render from that same object, so what the user sees in the studio is what customers see.
- **Tailwind and no new CSS files (AGENTS.md).** Apply tokens as CSS custom properties set inline on the menu's root element (for example `style={{ "--menu-accent": … }}`) and reference them from Tailwind arbitrary values such as `bg-[var(--menu-bg)]`. This changes the whole look without adding stylesheets.
- **Fonts:** keep a curated list of font pairings, loaded only for the selected theme (avoid loading every font). Adding a font package or font links is a frontend dependency or HTML change, so confirm with the user first.
- **Contrast guard:** a small pure function that takes an accent color and returns readable text and tint colors. It is easy to unit test (`*.test.ts` next to it), and should be built before the studio UI.
- **Persistence needs a backend change.** Today there is no menu or business model to attach a theme to. Options, in order of effort: (a) keep the theme in `localStorage` for a Phase 1 prototype, (b) add a `theme` field to the user, (c) add it to a future business or menu model. Anything beyond (a) must update `backend/openapi.yaml` and `frontend/src/api.ts` in the same change, and per the user's memory, ask before adding packages or tests in `backend/`.
- **Images for backgrounds** need an upload endpoint and storage, which doesn't exist yet. Treat "your own image" as a later phase.
- **Public menu route:** the customer-facing page doesn't exist yet. It should work without login, so it needs a public route and API read endpoint outside `ProtectedRoute`.
- **Storybook:** add a story per theme for the public menu components, using the existing MSW setup. Keep the `ai-generated` tag until a human has reviewed each story.
- **Relationship to the other briefs:** `design-brief.md` P2 item 9 (menu preview) is the starting point for the public menu here. Build the theme token system before the studio UI.
