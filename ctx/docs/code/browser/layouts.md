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

The header precedes the publication sequence and follows the adaptive composition in [product UI](../../product/experience/ui.md). Component and link mapping belong to [page-composition.md](page-composition.md). Status feedback follows loaded publications so pagination failures and recovery remain close to the end of the stream. The sentinel remains after all loaded cards. Hidden cards stay in the feed region so they can be restored immediately.

## Layout Usage

The Feed Page is the only page and always uses the Feed Layout.
