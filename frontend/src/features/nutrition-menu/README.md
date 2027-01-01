# EvolveX Side Table — Nutrition Menu

Self-contained, additive feature. Nothing else in Meet_EvolveX was changed.

## Files
- `SideTableMenu.jsx` – the component (React 18, no new dependencies)
- `sideTableData.js` – ALL dishes, nutrition values, image URLs, ring scales
- `sideTable.css` – every rule is scoped under `.evolvex-side-table`
- `index.js` – exports

## Plug it in (when you're ready — not applied automatically)
```jsx
import SideTableMenu from './features/nutrition-menu';
// anywhere inside an existing page:
<SideTableMenu />
```
Or as its own route in `App.jsx`:
```jsx
<Route path="/menu" element={<SideTableMenu />} />
```
Props (all optional): `dishes`, `categories`, `defaultCategory`, `eyebrow`, `title`, `subtitle`, `className`.

## Editing content
Edit `sideTableData.js` only. Per dish: `name, image, imageAlt, calories, protein, weight, prepTime, category, description, mood, featured`.
- `featured: true` picks the large hero dish for that category.
- `mood` is the fallback/underline colour.
- Ring fill = value ÷ `RING_SCALE` (visual only, no nutrition maths).
- "Top protein / Lightest / Fastest" badges are derived from the data automatically.

## Images
Photos are remote URLs built by the `photo()` helper in `sideTableData.js`.
To use your own, drop files into `frontend/public/images/nutrition/` and set
`image: '/images/nutrition/paneer-tikka-bowl.jpg'`. If any image fails to load,
the card shows a styled placeholder instead of a broken icon.

## Fonts
The CSS loads Bricolage Grotesque (already used by the project) and Caveat (handwritten titles) via Google Fonts, used only inside the wrapper.
