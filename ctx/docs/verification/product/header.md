# Application Header Verification

- Path: `ctx/docs/verification/product/header.md`
- Changed: `20261215`

Primary declaration: [Product UI](../../product/experience/ui.md). Secondary: [page composition](../../code/browser/page-composition.md), [interaction](../../product/experience/interaction.md), [MVP scope](../../product/constraints/mvp-scope.md).

## Required Observations

- Feed and focused permalink retain one header visible while scrolling; About then title on the left, Refresh then Filter then Settings centered independently of side widths, Feedback then Source on the right. At constrained width, identity and project links occupy the first row at opposite edges and controls occupy a centered second row. No horizontal overflow; all controls accessible, target at least 44 × 44 CSS pixels.
- No tagline or editorial disclaimer in the header. About opens the bilingual description with the existing AI-summary caution. Title returns to the feed; Refresh, Filter and Settings retain their declared behavior.
- Functional controls retain their button treatment; Feedback and Source are visually distinct borderless native links to the exact destinations in page composition, with recognized icons, accessible names, hints, keyboard focus, new-tab behavior and noopener/noreferrer. Navigation does not pass reader identity, attention or publication context, record attention or change the feed.

Inspect DOM, events and link contracts using the declared Node.js fixtures. For rendered evidence, a human observes the feed and focused permalink at wide and constrained browser widths, checks order, independent centering, overflow, scrolling persistence, control/link treatment and 44 × 44 CSS-pixel minimum targets (browser inspection is permitted). Static/fixture checks alone do not prove responsive geometry. Report observed widths and any unchecked geometry as a blind spot; do not introduce automated browser/e2e tests or a new testing stack.
