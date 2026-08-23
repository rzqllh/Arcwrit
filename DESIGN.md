---
name: Rangkai
description: A light editorial planning entry that resolves into a focused graphite project workspace.
colors:
  paper: "#fafafa"
  white: "#ffffff"
  paper-raised: "#f4f4f5"
  ink: "#18181b"
  ink-muted: "#52525b"
  hairline: "#d4d4d8"
  mint-action: "#10b981"
  mint-action-bright: "#34d399"
  mint-ink: "#052e16"
  violet-structure: "#7c3aed"
  violet-structure-soft: "#a78bfa"
  coral-warning: "#e85d75"
  coral-warning-bright: "#fb7185"
  coral-danger: "#c93f56"
  coral-danger-bright: "#f43f5e"
  graphite-surface: "#202024"
  graphite-raised: "#29292e"
  graphite-muted: "#a1a1aa"
  graphite-border: "#3f3f46"
typography:
  display:
    fontFamily: '"Rangkai Editorial", Newsreader, Georgia, serif'
    fontSize: "clamp(3.2rem, 6.4vw, 5.8rem)"
    fontWeight: 640
    lineHeight: 0.96
    letterSpacing: "-0.035em"
  headline:
    fontFamily: '"Rangkai Editorial", Newsreader, Georgia, serif'
    fontSize: "clamp(2.3rem, 4vw, 4rem)"
    fontWeight: 640
    lineHeight: 1.02
    letterSpacing: "-0.035em"
  operator-title:
    fontFamily: 'Aptos, "Segoe UI Variable", "Segoe UI", ui-sans-serif, system-ui, sans-serif'
    fontSize: "clamp(2.25rem, 4vw, 4rem)"
    fontWeight: 680
    lineHeight: 0.98
    letterSpacing: "-0.04em"
  body:
    fontFamily: 'Aptos, "Segoe UI Variable", "Segoe UI", ui-sans-serif, system-ui, sans-serif'
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: "normal"
  label:
    fontFamily: 'Aptos, "Segoe UI Variable", "Segoe UI", ui-sans-serif, system-ui, sans-serif'
    fontSize: "0.82rem"
    fontWeight: 760
    lineHeight: 1.2
    letterSpacing: "0.09em"
rounded:
  compact: "7px"
  field: "8px"
  control: "9px"
  button: "10px"
  panel: "12px"
  editorial: "14px"
  circle: "50%"
spacing:
  2xs: "4px"
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "18px"
  xl: "24px"
  2xl: "32px"
  3xl: "48px"
  4xl: "64px"
  5xl: "72px"
components:
  button-primary-public:
    backgroundColor: "{colors.mint-action}"
    textColor: "{colors.mint-ink}"
    typography: "{typography.body}"
    rounded: "{rounded.button}"
    padding: "0 17px"
    height: "44px"
  button-primary-builder:
    backgroundColor: "{colors.mint-action-bright}"
    textColor: "{colors.mint-ink}"
    typography: "{typography.body}"
    rounded: "{rounded.button}"
    padding: "0 17px"
    height: "44px"
  button-secondary-public:
    backgroundColor: "{colors.paper-raised}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.button}"
    padding: "0 17px"
    height: "44px"
  button-secondary-builder:
    backgroundColor: "{colors.graphite-raised}"
    textColor: "{colors.paper-raised}"
    typography: "{typography.body}"
    rounded: "{rounded.button}"
    padding: "0 17px"
    height: "44px"
  input-public:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "15px"
  input-builder:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper-raised}"
    typography: "{typography.body}"
    rounded: "{rounded.field}"
    padding: "11px 12px"
    height: "46px"
  card-editorial:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.editorial}"
    padding: "18px"
  card-builder:
    backgroundColor: "{colors.graphite-surface}"
    textColor: "{colors.paper-raised}"
    rounded: "{rounded.panel}"
    padding: "24px"
---

# Design System: Rangkai

## Overview

**Creative North Star: "The Working Blueprint"**

Rangkai presents planning as a document becoming operational. Public pages are a light editorial world: generous paper space, assertive Newsreader headlines, hairline rules, and a semantic blueprint that makes the product mechanism visible. The authenticated application moves into a graphite operator world: denser information, sans-serif type, register-like rows, and tonal surfaces built for repeated work.

The two worlds are intentionally related rather than visually identical. Mint stays the action and progress signal, violet stays the language of structure and focus, and coral stays reserved for warnings or destructive states. Shape, focus behavior, compact labels, and restrained motion carry continuity from idea entry through authentication, project setup, and the Project Register.

**Key Characteristics:**

- Light editorial public surfaces transition into dark graphite operator surfaces.
- Large self-hosted Newsreader display type gives way to compact sans-serif workspace hierarchy.
- Mint actions, violet structure, and restrained coral status cues keep one semantic palette across themes.
- Semantic blueprint diagrams and register rows show connected decisions instead of generic chat or dashboard cards.
- Motion explains arrival, focus, loading, and state change; reduced motion resolves those changes immediately.

## Colors

The palette is role-driven across two themes. The same `--rangkai-color-*` custom properties are remapped by `[data-theme="builder"]`; implementations should consume those variables rather than hard-code a theme switch inside components.

### Primary

- **Public Mint** (`mint-action`): the primary action on paper surfaces, plus wordmark and affirmative accents.
- **Operator Mint** (`mint-action-bright`): the brighter builder-theme mapping for primary actions and active capability cues.
- **Deep Mint Ink** (`mint-ink`): text and icon color on both mint actions so the button remains dark, crisp, and readable.

### Secondary

- **Structural Violet** (`violet-structure`): public focus outlines, blueprint structure, and secondary semantic emphasis.
- **Operator Violet** (`violet-structure-soft`): the lighter builder mapping for focus and structural state against graphite.

### Tertiary

- **Restrained Coral** (`coral-warning`) and **Public Destructive Coral** (`coral-danger`): warning and destructive roles on light surfaces.
- **Operator Coral** (`coral-warning-bright`) and **Operator Destructive Coral** (`coral-danger-bright`): the corresponding higher-luminance roles on graphite.

### Neutral

- **Editorial Paper** (`paper`), **Clean Surface** (`white`), and **Raised Paper** (`paper-raised`): public canvas, cards, and quiet controls.
- **Graphite Ink** (`ink`) and **Muted Ink** (`ink-muted`): public foreground and secondary copy; Graphite Ink also becomes the builder background.
- **Editorial Hairline** (`hairline`): public rules, field strokes, and section boundaries.
- **Graphite Surface** (`graphite-surface`) and **Raised Graphite** (`graphite-raised`): builder panels and interactive raised states.
- **Muted Graphite Text** (`graphite-muted`) and **Graphite Divider** (`graphite-border`): builder secondary copy, icons, and structural rules.
- Builder foreground reuses Raised Paper; public and builder semantic assignments therefore stay visibly related.

**The Two Worlds, One Vocabulary Rule.** Theme values may invert luminance, but mint remains action, violet remains structure or focus, and coral remains warning or destructive meaning.

**The Mint Means Action Rule.** Use mint for the main action, affirmative check, or active capability; do not spread it across passive decoration.

**The Coral Is Consequence Rule.** Coral appears only when the interface needs attention, communicates a limit, or represents a destructive outcome.

## Typography

**Display Font:** Rangkai Editorial, the self-hosted Newsreader variable face, with Georgia and serif fallbacks.

**Body Font:** Aptos, Segoe UI Variable, Segoe UI, then the native UI sans-serif stack.

**Character:** Newsreader makes the public experience feel edited and deliberate, while the sans stack keeps forms, metadata, and the operator workspace fast to scan. The wordmark also uses the sans stack, keeping identity compact next to its mint brace mark.

### Hierarchy

- **Display** (640, fluid `3.2rem–5.8rem`, 0.96 line-height): short public hero statements, balanced and capped near 12 characters per line.
- **Headline** (640, fluid `2.3rem–4rem`, 1.02 line-height): public process, output, authentication, and not-found headings.
- **Operator Title** (680, fluid `2.25rem–4rem`, 0.98 line-height): workspace page titles in the body sans stack, with tight tracking.
- **Body** (400, `1rem`, 1.55 line-height): interface copy; explanatory public paragraphs open to roughly 1.65 line-height and stop around 52–58 characters.
- **Label** (720–780, approximately `0.68rem–0.9rem`, uppercase with `0.08em–0.09em` tracking where structural): field labels, register headings, blueprint node types, capacity, and account-plan metadata.

**The Serif-to-Sans Threshold Rule.** Newsreader belongs to the editorial public story; authenticated operator headings and all controls remain in the sans stack.

**The Compact Metadata Rule.** Status, hierarchy, and section labels are small and weighty, often uppercase and tracked; sentence copy never inherits that treatment.

## Layout

Public content sits inside a centered container capped at 1240px with 24px side gutters. The first viewport is a two-column composition: copy and the idea composer on the left, a real semantic blueprint on the right. The grid uses approximately equal columns, a 420px minimum for the preview, a fluid 48–112px gap, and generous 72px/96px vertical padding. Later sections alternate editorial copy with ruled process rows, then close with a full-width violet output panel.

The authenticated shell uses a sticky 252px sidebar and a main column padded with a fluid 32–72px inset. Workspace content is capped at 1120px. Project inventory is a register: ruled rows at a 76px minimum height, a wide text column, then compact status and 44px action columns. Setup and foundation surfaces use focused panels rather than an equal-card dashboard grid.

At 960px, the landing hero becomes one column, the blueprint preview caps at 640px, and the sidebar narrows to 216px. At 720px, the public gutter becomes 16px, utility navigation links hide, editorial sections stack, the desktop sidebar disappears, and a fixed 64px mobile app header takes over. At 430px, blueprint branches become a vertical connected tree, workspace actions stack, archived restore becomes full-width, and form actions reverse into a single column. The implementation is designed to remain usable from 360px without horizontal page scroll.

**The Mechanism in View Rule.** The public first viewport must pair a real idea-entry path with a semantic blueprint demonstration; product mechanism outranks decorative imagery.

**The Register, Not Cards Rule.** Project collections use scan-friendly ruled rows. Do not turn every project into an isolated floating card.

## Elevation & Depth

Public depth is quiet and ambient. The idea composer uses `0 18px 45px -28px rgba(24, 24, 27, 0.42)`, the blueprint preview uses `0 24px 70px -42px rgba(24, 24, 27, 0.5)`, and the authentication panel uses `0 22px 60px -38px rgba(24, 24, 27, 0.48)`. Borders, paper tones, and whitespace still do most of the separation.

The builder is flat by default: Graphite Ink, Graphite Surface, and Raised Graphite establish depth through tonal layering and dividers, not floating shadows. Hover rows and controls move one tonal step; dialogs or future overlays should not make shadow a general surface treatment without evidence from the implemented system.

**The Ambient-on-Paper Rule.** Shadows are broad, low-contrast, and limited to major public panels.

**The Tonal-on-Graphite Rule.** Builder hierarchy comes from adjacent graphite values, borders, and density; never add glow.

## Shapes

The form language is gently squared. Compact counters and chips use 7px corners; fields use 8–9px; primary and secondary buttons use 10px; builder panels use 12px; major editorial cards use 14px. Circular geometry is reserved for loading indicators and icon marks. One-pixel rules and borders keep the rounded shapes precise rather than soft or bubbly.

**The Restrained Radius Rule.** Radius grows with surface scale, from compact metadata to editorial panels; controls do not become pills.

## Components

### Buttons

- **Shape:** 44px minimum height, 10px corners, 17px horizontal padding, strong sans label, and a compact 9px icon gap.
- **Primary:** mint fill with Deep Mint Ink; public buttons start at Public Mint and brighten to Operator Mint on hover, while builder buttons use Operator Mint at rest.
- **Secondary:** Raised Paper on public pages and Raised Graphite in the builder; hover moves toward the local border tone.
- **Press / Focus / Disabled:** press translates down 1px over the instant duration; keyboard focus uses a 3px violet outline with a 3px offset; disabled controls keep their layout but drop to 48% opacity and use a not-allowed cursor.
- **Icon-only:** always 44×44px with a transparent rest state and an elevated hover surface.

### Cards / Containers

- **Editorial panels:** white or a pale semantic tint, 14px corners, 18–48px internal padding, optional ambient shadow, and sparse one-pixel borders.
- **Builder panels:** Graphite Surface, 12px corners, usually 24–26px padding, and no resting shadow.
- **Register rows:** 76px minimum height with top/bottom graphite rules; hover adds Graphite Surface without lifting the row.

### Inputs / Fields

- **Public:** paper background inside a white panel, 9px corners, a one-pixel Editorial Hairline border, and 15px padding for the idea textarea.
- **Builder:** Graphite Ink field inside Graphite Surface, 8px corners, 46px minimum height, and 11×12px padding.
- **Focus:** the border becomes the local mint and gains a 3px translucent mint ring; the global violet outline remains the keyboard-visible fallback.
- **Error / Disabled:** invalid content is paired with explicit alert text, never only a coral border; disabled actions preserve labels and use opacity rather than disappearing.

### Navigation

The public header is a 76px ruled editorial bar with a compact wordmark, sparse text links, and a quiet raised login control. The desktop workspace uses a dark sticky sidebar with 44px rows and tonal hover states. Below 720px it is replaced by a fixed 64px bar containing only the wordmark and the primary create action.

### Blueprint Preview

The signature public diagram uses a faint 22px violet grid, a pale mint Product node, pale violet Module nodes, one-pixel violet connectors, uppercase node types, and mint checks. On narrow screens the two branches stack into one connected vertical tree rather than shrinking unreadably.

### Status and Feedback

Draft, Planning, Ready, and Archived use compact 7px chips with both text labels and tonal color changes. Limit and inline-error notices pair pale coral text with a deep coral surface. Loading uses a bordered spinner with a mint leading edge; empty and error states center a short explanation and an immediate recovery action. Success feedback combines text with a check icon.

Motion stays semantic: button and hover feedback use the 120ms/200ms durations, blueprint branch arrival uses 560ms with an ease-out curve, and spinners rotate only while work is pending. `prefers-reduced-motion: reduce` removes smooth scrolling and collapses all animation/transition durations to effectively instant feedback.

## Do's and Don'ts

### Do:

- **Do** preserve the public-to-builder transition: editorial paper becomes focused graphite without changing the semantic palette.
- **Do** use the shared `--rangkai-color-*` and `--rangkai-duration-*` variables so theme and reduced-motion mappings remain intact.
- **Do** keep mint rare enough to identify the primary action or affirmative state immediately.
- **Do** demonstrate planning with connected semantic structures, metadata, and readable hierarchy.
- **Do** keep primary controls at least 44×44 CSS pixels and retain a visible violet keyboard focus state in both worlds.
- **Do** preserve loading, empty, error, limit, disabled, archived, and success treatments when extending a workflow.

### Don't:

- **Don't** use Newsreader for authenticated workspace controls or data-heavy operator headings.
- **Don't** replace the Project Register with a generic grid of equal floating cards.
- **Don't** use violet as a competing primary action or coral as decorative emphasis.
- **Don't** add glow, heavy shadow, glass effects, or continuous background motion to the builder.
- **Don't** communicate decision or project status through color alone; retain text and icon cues.
- **Don't** shrink the desktop blueprint at mobile widths; reflow it into the implemented vertical connected tree.
