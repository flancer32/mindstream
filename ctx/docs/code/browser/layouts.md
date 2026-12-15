# Layouts

- Path: `ctx/docs/code/browser/layouts.md`
- Template Version: `20260726`
- Changed: `20261215`

## Purpose

Defines the structural layout used by the browser application.

## Layout Catalogue

### Feed Layout

Regions:

- header — application identity, application controls, and external project links;
- feed — ordered publication-card sequence;
- status — loading, empty, filtered-empty, or failure feedback;
- sentinel — non-visible progressive-loading trigger.

## Region Rules

The compact header precedes the publication sequence and remains visible while scrolling. Its three groups use a single row when space permits, with the control group centered relative to the header; at narrower widths, identity and project links share the first row and controls are centered in a second row. The identity menu occupies the application-control group. No editorial-note region exists in the header. Status feedback follows loaded publications so pagination failures and recovery remain close to the end of the stream. The sentinel remains after all loaded cards. Hidden cards stay in the feed region so they can be restored immediately.

## Layout Usage

The Feed Page is the only page and always uses the Feed Layout.
