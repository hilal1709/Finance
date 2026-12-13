---
name: Digital Accounting
description: A calm operations workspace for accounting teams to review work, capacity, assets, and source data.
colors:
  bright-marine: "#246eb9"
  jade-green: "#4cb944"
  porcelain: "#fdfffc"
  vanilla-custard: "#f5ee9e"
  tomato: "#f06543"
  primary: "#246eb9"
  primary-foreground: "#fdfffc"
  primary-hover: "#1b5d9f"
  link: "#19568e"
  focus: "#246eb9"
  accent: "#e6f0fa"
  background: "#f2f3f2"
  surface: "#fdfffc"
  muted: "#edf3f8"
  foreground: "#10263d"
  muted-foreground: "#49627a"
  border: "#cfdde8"
  input-boundary: "#788fa5"
  sidebar: "#246eb9"
  sidebar-foreground: "#fdfffc"
  sidebar-muted-foreground: "#fdfffc"
  sidebar-accent: "#19568e"
  sidebar-focus: "#f5ee9e"
  success: "#4cb944"
  success-soft: "#e7f6e3"
  success-ink: "#285f24"
  warning: "#f5ee9e"
  warning-soft: "#fbf8d7"
  warning-ink: "#615413"
  danger: "#f06543"
  danger-soft: "#fce9e3"
  destructive: "#9c3522"
  chart-baseline: "#377f30"
typography:
  display:
    fontFamily: "IBM Plex Sans Variable, IBM Plex Sans, sans-serif"
    fontSize: "2.5rem"
    fontWeight: 630
    lineHeight: 1.09
    letterSpacing: "-0.035em"
  body:
    fontFamily: "IBM Plex Sans Variable, IBM Plex Sans, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
  mono:
    fontFamily: "IBM Plex Mono, monospace"
    fontSize: "0.75rem"
  label:
    fontFamily: "IBM Plex Sans Variable, IBM Plex Sans, sans-serif"
    fontSize: "0.6875rem"
    fontWeight: 600
    lineHeight: 1.35
    letterSpacing: "0.06em"
rounded:
  sm: "9px"
  md: "14px"
  lg: "18px"
spacing:
  sm: "0.5rem"
  md: "1rem"
  panel: "20px"
  lg: "1.5rem"
  xl: "2rem"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    rounded: "{rounded.sm}"
    height: "2.75rem"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.md}"
    padding: "1.25rem"
---

## Overview

Ledger Editorial uses a Bright Marine sidebar, a Porcelain top bar and a dark pill search field. The four summary cards give a quick reading of the month. The daily queue keeps ownership, deadlines and current status together.

## Colors

The five palette values are defined in [globals.css](src/app/globals.css). Use the semantic CSS variables or their shadcn utilities in components. The darker shades and pale tints keep text, boundaries, and active states legible.

| Palette | Value | UI roles |
| --- | --- | --- |
| Bright Marine | `#246eb9` | `--primary` for actions, `--ring` for focus on light surfaces, `--accent` for selection and information, and `--sidebar` for dark navigation and summary panels. |
| Jade Green | `#4cb944` | `--success` for completed and validated states, paired with `--success-soft` and `--success-ink`. |
| Porcelain | `#fdfffc` | `--paper` for cards and forms, `--primary-foreground` for primary buttons, and `--sidebar-foreground` for dark panels. |
| Vanilla Custard | `#f5ee9e` | `--warning` for attention markers, with `--warning-soft` and `--warning-ink` for warnings. `--sidebar-ring` gives dark navigation a bright focus cue. |
| Tomato | `#f06543` | `--danger` for error accents, with `--danger-soft` and `--destructive` for error messages and invalid controls. |

The operational summary uses green for completed work, yellow for utilization, and coral for exceptions; the active-work metric stays neutral. Use dark foreground text on these colored surfaces and keep their labels visible.

Use `--background` for the workspace canvas, `--foreground` and `--muted-foreground` for text, `--border` for dividers, and `--input` for form boundaries. Pair status colors with a text label or an accessible icon and label. Keep regular text at 4.5:1 contrast and meaningful control outlines and icons at 3:1 or higher.

## Typography

IBM Plex Sans Variable carries interface labels, headings, and prose. IBM Plex Mono is reserved for IDs and tabular codes. Headings use compact tracking; operational numbers should be easy to compare at a glance.

## Layout

Use full navigation labels from 1200px, an 88px rail on smaller desktops, and a drawer at 900px and below. Four compact cards show completed work, active work, utilization and exceptions above the priority queue. Team capacity and manual notices sit beside the queue on wide screens. The notice groups sources by SAP period. Review items follow below. The cards use green, Porcelain, yellow and Tomato backgrounds in that order. At 760px and below, switch to a two-column grid. At 1120px and below, place supporting panels after the queue. Tasks and assets lead with their filtered directories, Analytics with its trend chart, Imports with its upload and mapping stages, and Team with its roster. At 760px and below, login shows the form before the illustrated preview. Phone-sized priority rows stack their metadata. Wide data tables scroll inside their own region.

## Elevation & Depth

Use Porcelain panels with the subtle downward shadow in `--shadow-paper`. Reserve `--shadow-selection` for moving navigation and period highlights. Separate rows with one-pixel rules. Use `--shadow-raised` for toast and `--shadow-overlay` for the task dialog. The modal backdrop dims the workspace while keeping its context visible.

## Shapes

Use `--radius-control` (9px) for controls, `--radius-panel` (14px) for panels, and `--radius-overlay` (18px) for dialogs and the login frame. Use `--space-panel` (20px) between panels. Give form fields the `--input` boundary and a 2px focus outline. Keep table rows compact and use pills for short statuses and metadata.

## Content

Give each fact, instruction and action one visible home per view. Use the shared search field for the active directory. Put common units or reporting periods in a heading and keep row labels specific. Keep explanations only when they add a decision, a constraint, or a next step. Show a failure once where the user can resolve it. Preserve accessible names, simulation context, and credit links.

## Components

- Primary actions pair Bright Marine with Porcelain labels. Secondary actions use quiet outlines or text treatments.
- Status labels use restrained, contextual color and explicit text; color never carries meaning alone.
- Use lazy-loaded Chart.js bar charts through react-chartjs-2, with accessible expandable data tables so values are available without relying on the canvas, color, or hover.
- Actual versus baseline bar charts use Bright Marine (`--chart-1`) for actual values and a deeper Jade Green (`--chart-2`) for the baseline, with explicit series labels and monthly/YTD modes.
- Contributor charts use signed horizontal bars around zero to distinguish positive and negative contributions; preserve signs and values in the expandable data table.
- Capacity tracks are progress indicators, not Chart.js charts.
- The overview utilization, task capacity, and team roster percentages use the same simulated hours against 40 weekly hours per person.
- Toasts announce success, information, warnings and errors with clear labels. Success, information and warning messages last six seconds, with the timer paused on hover or focus. Error toasts stay until dismissed, corrected, or retried. Task errors appear inside the task dialog.
- Banners pair a leading icon with a status tint and supporting copy. Every module and login have a manual Swiper carousel for supporting context. Previous and next remain accessible by keyboard and slides respond to touch gestures. The overview notice can be dismissed.
- All workspace modules and login use local shadcn/ui `base-nova` primitives under `src/components/ui/`: Button, Input, Label, Select, Card, Badge, Table, Avatar, Progress, Alert, Skeleton, Collapsible, Tabs, Dialog, and Sheet. Do not rebuild their controls in feature markup. Layout containers, headings, links, and Chart.js canvases remain semantic HTML or purpose-built components.
- Inputs retain native types, autocomplete, validation, and associated labels. Use the controlled Base UI Select with labeled options, typeahead, arrow keys, Escape, a visible selected marker and a scrollable popup for filters, imports and the task dialog. Table primitives preserve semantic structure and caller-owned horizontal scroll regions.
- The task dialog keeps its form until the save succeeds. Asset details open in a right-side Sheet from the asset identifier. Base UI manages focus trapping, Escape, scroll locking, and focus restoration for both, including the mobile navigation Sheet.
- Controlled comparison tabs reuse `AnimatedTabs`, adapted from Aceternity Tabs with a shared-layout highlight and stable Base UI keyboard navigation. Keep motion on the selection highlight, not the accounting data; disable its travel for reduced-motion users.
- Use local Lottie scenes for source sheets, column mapping, equipment links, the empty work tray and period comparison. Replay on pointer entry, pause offscreen and use the settled frame for reduced motion.
- Aceternity Card Hover Effect is composed into the shared shadcn Card as `AceternitySurface`: a quiet full-border hover/focus highlight without moving accounting data. Metric values remain stationary while the meter fills. Sidebar uses the Aceternity responsive composition and label motion with a shared active-navigation highlight; shadcn Sheet supplies accessible mobile behavior.
- Keep carousel navigation controls mounted and announce the selected slide. File Upload adapts Aceternity's shared-layout tile with shadcn Input/Label/Button, accessible single-file selection, drag/drop, format/20 MB validation, and explicit removal.
- Stateful Button combines the Aceternity loading treatment with shadcn Button for task saves and login. Its pending state follows actual network/form status, never fabricated success.
- Use local [Lordicon](https://lordicon.com/) animations for navigation, notification, settings, files and success. The shared Icon uses static stroke fallbacks and simple static control marks. Keep a visible [attribution](https://lordicon.com/docs/license/attribution) in the workspace footer and login. Label icon-only buttons and keep the Trace Loop as the brand mark.
- Use daisyUI with the d- prefix, themes disabled and only steps and loading enabled. The shared palette controls import stages and the pending spinner. Keep browser file drops for external files. Use dnd kit for future in-app dragging.
- Reserve the five-color geometric motif for the illustrated login panel. Use Lottie for empty work and asset results. Avoid animated decorations in data tables.

## Motion

- GSAP draws the heading trace for 460 ms and settles the endpoint over 180 ms with an 80 ms overlap. The heading and panel content render immediately. During route loading, GSAP loops the Trace Loop dot and indeterminate indicator in 1.1-second cycles over table or form skeletons.
- Anime.js gives control feedback over 180 ms and animates toast entry over 220 ms. Toast exit and select transitions take 180 ms. The task dialog uses 220 ms transitions for opening and closing. AOS cues one supporting panel over 320 ms. Swiper moves between manually selected slides over 320 ms.
- Reduced motion displays the finished trace, static icons and loading mark, and the settled Lottie frame. Carousel changes are immediate. Controls retain visible focus and state feedback.

## UberDesigner patterns

Keep the five brand colors, IBM Plex, the existing information order and keyboard controls.

| Reference | Application | Constraint |
| --- | --- | --- |
| [Paper Widgets](https://uberdesigner.ai/t/paper-widgets) | Use light paper surfaces, tabular numerals at weight 510, segmented capacity tracks and a compact slide position marker. | Keep the content stationary. Animate the meter or active marker only. |
| [Flowline Board](https://uberdesigner.ai/t/flowline-board) | The shared Metric card pairs a count with a 10 × 10 dot meter. Each dot represents one percentage point, rounded to the nearest integer. | Use a numerator and denominator from the same dataset as the text. Hide the meter for a zero denominator. Keep Chart.js for analytical charts. |
| [Spotlight Tabs](https://uberdesigner.ai/t/spotlight-tabs) | Use a moving Porcelain selection on blue navigation and a blue selection with a narrow highlight in the period control. | Move the selection over 300 ms on user input. Keep focus and text stable. |
| [PDF Parse](https://uberdesigner.ai/t/pdf-parse) | During file reading, show a moving line in the upload area. Link the active field to its mapped source header and sample values with matching emphasis. | Reveal the column inside the table on focus or selection. Preserve vertical scroll, validation and explicit confirmation. |

The four ratios are completed work against its monthly target, items needing attention among active work, used hours against weekly team capacity, and high-impact exceptions among all exceptions. The numbers appear immediately. Dot meters reveal in ten steps over `--motion-meter` (380 ms), staggered by 45 ms. Reduced motion shows the final state and omits scanning, spring travel and meter transitions.

## References

- Sliding navigation and period selection inform the local sidebar and tab treatments. [21st.dev Animated Sidebar](https://21st.dev/@unlumen/components/sidebar-001) · [21st.dev Segmented Tabs](https://21st.dev/@micka_design/components/tabs-base)
- Tonal panels and the framed login inform the workspace composition. [HorizonX NexusFlow](https://horizonx.so/explore/nexusflow-dashboard) · [HorizonX Kurage](https://horizonx.so/explore/kurage-dashboard)

### Local Lordicon assets

Keep the files in `public/lordicon/` paired with the [Lordicon credit](https://lordicon.com/docs/license/attribution). The following source IDs identify each animation on the Lordicon CDN.

| Use | Source ID | Use | Source ID | Use | Source ID |
| --- | --- | --- | --- | --- | --- |
| Home | cnpvyndp | Tasks | wzwygmng | Asset | vysznwyv |
| Analytics | abwrkdvl | File | rbbnmpcf | People | kthelypq |
| Settings | lecprnjb | Bell | psnhyobz | Success | jvihlqtw |

## Do's and Don'ts

- Do keep the priority queue directly beneath the four operational metrics.
- Do show source period and simulation status wherever sample data could be mistaken for live data.
- Do use checkmarks only for validated, completed, or successful states.
- Don't use sparkle motifs, decorative icon grids, or oversized KPI cards.
- Don't use motion to delay reading or interacting with accounting data.
