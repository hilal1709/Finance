<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Design system

Read `DESIGN.md` before creating or changing website UI, and follow its palette, components, references, motion, accessibility, and responsive guidance. Reuse the existing shadcn/ui and Aceternity-based components and shared theme; use scoped daisyUI steps and loaders, Lordicon with attribution, Lottie illustrations, and Chart.js for charts as documented there. Use dnd kit for future in-app drag and drop. Apply the UberDesigner patterns documented in DESIGN.md to metric cards, active selections, progress and source previews. Keep banners, toasts, dialogs, selects, and loading states consistent with the design system. Follow the content guidance in DESIGN.md to avoid duplicate copy, controls and feedback.
