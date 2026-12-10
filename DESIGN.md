# Design Direction: Lily's Ethereal Gothic Digital Library (PerpusUKK)

## 1. Visual Identity & Soul

This digital school library system draws its aesthetic directly from Lily's artwork in Wuthering Waves: an **ethereal, dreamy-gothic editorial sanctuary** anchored in layered violet, lilac parchment, and orchid-pink highlights against deep twilight plum surfaces.

Rather than feeling like a generic pastel SaaS admin template, the interface evokes a curated, tranquil nocturnal archive:
- **Editorial Contrast:** Deep violet navigation and focal panels (`#30243F`) anchor airy lilac-tinted reading surfaces (`#EBDCF7` and `#F6EAFB`), echoing dark velvet ribbons against luminous petals.
- **Selective Radiance:** Soft orchid pink (`#F0CDEB`) and bright lilac (`#C69BE8`) highlight key states, featured volumes, and active bookmarks, never smeared indiscriminately across every card.
- **Scholarly Precision:** Book metadata, ISBNs, circulation dates, and stock counts use clean tabular geometry so librarians and students can scan records rapidly without visual clutter.

## 2. Color Palette & WCAG Contrast Strategy

| Token | Hex | Role | Verified Contrast Notes |
|---|---|---|---|
| `--color-primary` | `#9065BB` | Primary brand accent, borders, focus rings, chart fills, non-text UI indicators | 3.79:1 on `#F6EAFB` and 3.38:1 on `#EBDCF7` (passes WCAG 1.4.11 3:1 non-text contrast). With `#FFFFFF` normal text it is 4.41:1, so small-text primary buttons use `--color-primary-ink` (`#7B51A6` -> 5.88:1) or `--color-deep-purple` (`#62427F` -> 8.06:1) paired with `#9065BB` accents. |
| `--color-secondary` | `#C69BE8` | Highlights on dark surfaces, active indicators, secondary chart series | 6.38:1 on `#30243F` (AA Pass) and 6.38:1 with `#30243F` text on `#C69BE8` |
| `--color-accent` | `#F0CDEB` | Soft orchid highlight chips, luminous dark-mode focal accents | 10.10:1 on `#30243F` (AAA Pass); pair with `#30243F` text on light surfaces |
| `--color-bg` | `#EBDCF7` | Primary canvas background (lilac parchment) | `#49345F` text = 8.31:1 (AAA Pass) |
| `--color-surface` | `#F6EAFB` | Elevated reading cards, tables, modals, form panels | `#49345F` text = 9.32:1 (AAA Pass); `#62427F` = 6.94:1 (AA Pass) |
| `--color-muted` | `#B68ADB` | Structural hairlines, muted ornaments, chart gridlines (non-text only) | Never used for small body text on light backgrounds |
| `--color-deep-purple` | `#62427F` | Primary solid action fills, section headers, strong borders | `#FFFFFF` on `#62427F` = 8.06:1 (AAA Pass) |
| `--color-dark-surface` | `#30243F` | Dark navigation rail, editorial spotlight hero, auth showcase panel | `#F6EAFB` text = 12.47:1 (AAA Pass) |
| `--color-text` | `#49345F` | Primary body copy and headings on light surfaces | 8.31:1 on `#EBDCF7`, 9.32:1 on `#F6EAFB` |

## 3. Typography

- **Display / Editorial Titles:** `Cormorant Garamond` (bundled locally via `@fontsource/cormorant-garamond`): literary serif proportions that bring archive gravitas to book titles, page headers, and auth framing.
- **UI / Body / Tables:** `Plus Jakarta Sans` (bundled locally via `@fontsource/plus-jakarta-sans`): clean, humanist legibility at small sizes with `tabular-nums` for dates, quantities, and KPI counts.
- **Catalog Codes / ISBNs:** `JetBrains Mono` (bundled locally via `@fontsource/jetbrains-mono`): applied strictly to ISBN-13 identifiers and transaction reference IDs for unambiguous digit scanning, never for page headings.

## 4. Antislop Dials & Levers

- **Design Read:** Digital School Library Management System for students and school librarians, in an ethereal dreamy-gothic editorial aesthetic inspired by Lily (Wuthering Waves), dial **ENERGY 2 / RHYTHM 2 / MOTION 2**.
- **One Focal Point Per Screen:**
  - *Student Dashboard:* Featured active/curated reading spotlight and immediate loan status above quick catalog search.
  - *Admin Dashboard:* Urgent action queues (Pending Approvals and Overdue Returns) paired with real circulation analytics, rather than four identical filler stat cards.
- **Identity Motif:** Subtle botanical-gothic hairline divider with a centered diamond-petal SVG mark (`1px` `--color-muted` rule) and sharp-yet-soft editorial card framing (`rounded-lg` / `rounded-xl`, never all-pill layouts).
- **Icons:** `lucide-react` per explicit user specification (R-37 confirmed override), paired with descriptive labels and consistent `1.75px` stroke weight.
- **Zero Fake Data / Zero Em Dashes / Full UI States:** Every metric, table, and chart pulls live PostgreSQL/Supabase data; every screen implements explicit Loading, Empty (with next action), and Error (with retry) states.
