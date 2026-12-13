# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What This Repo Is

GitHub profile repository (`jeffersongoncalves/jeffersongoncalves`). It auto-generates the profile README from a template (`README_plugin.md`) and a data file (`plugins.json`). There is no application code — just data, templates, and automation.

## Architecture

- **`plugins.json`** — Single source of truth for all packages. Top-level keys: `startkit` (`featured` array; `legacy` object keyed by version, e.g. `legacy.v4`, `legacy.v3` — each an array, add `legacy.v5` etc. as versions age out of `featured`), `filament` (`plugins`, `collaborator`), `laravel`, `laravelRust`, `laravelGo`, `laravelZero`, `cli`, `cliPython`, `cliGo`, `cliRust`, `cakephp`, `jetbrains`, `vscode`, `browserExtensions`, `obsidianPlugins`, `claudeCodePlugins`. Filament entries also carry `v3`/`v4`/`v5` boolean compatibility flags; `laravel` and `filament.plugins` entries carry a `category` key (valid keys + display order in the `CATEGORIES` object of `awesome.js`; missing/unknown → "Other") that groups those lists into `##` sections with a table of contents in their awesome-* repo (`laravelRust`/`laravelGo` too); `jetbrains` entries may carry `jetbrainsId` for the marketplace badge; `vscode` entries may carry `vscodeId` (publisher.extension form) for the VS Code Marketplace badge. `browserExtensions` entries render GitHub release + stars badges (not on Packagist). `obsidianPlugins` and `claudeCodePlugins` render GitHub release + stars badges too (not on any package registry — Obsidian plugins and Claude Code plugins/skills ship via GitHub releases, not npm/Packagist). `cakephp` entries carry a `repo` field (GitHub path under `jeffersongoncalves`) distinct from `package` (Packagist vendor is `jeffersonsimaogoncalves`), since the two owners differ — GitHub links/stars use `repo`, Packagist badges use `package`. `cli` is Composer/Laravel Zero CLIs (Packagist badges); `cliPython` is PyPI-distributed CLIs — `package` stays the GitHub repo path (for the link + stars badge), `pypi` carries the PyPI project name (for version + downloads badges). `laravelRust` is Laravel for Rust crates (`laravel-rust-*` repos, GitHub only — not on crates.io): same `category` as the `laravel-*` sibling, rendered grouped with release + tests-status + stars badges. `laravelGo` is the same for Laravel for Go packages (`laravel-go-*` repos, Go modules fetched from GitHub). `cliGo` is Go CLIs, desktop apps and agents shipped as binaries on GitHub Releases (release, release-asset downloads + stars badges; no extra field). `cliRust` is the same for Rust CLIs (e.g. jq-rust).
- **`README_plugin.md`** — Template with placeholders replaced at build time: `[AWESOME_LISTS]` (summary table: one row per awesome-* repo, with item count), `[YEARS]` (`currentYear − 2007`), `[RECENT_POSTS]` (5 latest posts from `https://jeffersongoncalves.dev.br/en/blog/feed`, EN + PT-BR links; if the site is down the posts already in `README.md` are kept), `[FILAMENT_COUNT]`, `[LARAVEL_COUNT]`, `[TOTAL_COUNT]`. The profile no longer renders per-package tables.
- **`awesome.js`** — One public `jeffersongoncalves/awesome-*` repo per `plugins.json` key (`LISTS`: key → repo, title, description, sections, columns). `pnpm run build:awesome` fetches metrics from `https://stats.jeffersongoncalves.dev.br/api/repos` (stars, latest release/tag, CI state, Packagist downloads — cached hourly by `repos:warm` in the `stats.jeffersongoncalves.dev.br` repo) and renders `dist/<repo>/README.md` with metrics as plain text. Why: ~2.2k shields.io badges on one page exceeded what shields.io + GitHub's image proxy load (most rendered broken). Only a handful of marketplace/PyPI badges remain. `CATEGORIES` (valid `category` keys + display order) lives here. Fails (no push) if the stats endpoint is down. **Archived repos** live in the optional `archived` array of a `LISTS` entry (`[title, repo, successor]`), not in `plugins.json` (the site sync and the profile counts read it): they render as a "🗄️ Archived" table (project → replacement) and don't count toward totals. This list is manual — whenever a repo from any list is archived, remove it from `plugins.json` **and** add it to that list's `archived` array, or it vanishes from the awesome repo (that is how awesome-php-cli/awesome-python-cli went blank after the Rust ports).
- **`update-plugins-compatibility.js`** — Queries Packagist API to auto-detect Filament version compatibility (v3/v4/v5) for each plugin by inspecting any `filament/*` constraint in `require`. Updates `plugins.json` in-place.
- **`update-readme.js`** — Renders `README.md` (summary + links via `LISTS` from `awesome.js`) from `README_plugin.md` + `plugins.json`, and also renders `AGENTS.md` (a plain link index of every repo, grouped by ecosystem, for AI tools trying to locate a project) directly from `plugins.json`. Runs in CI via `.github/workflows/update-readme.yml` and locally via `pnpm run build:readme`. Each section is auto-sorted by `package` (`localeCompare`) before rendering, so the order of entries in `plugins.json` doesn't affect the output. To change row formatting, badges, or placeholders, edit this file.
- **`README.md`** / **`AGENTS.md`** — Generated output. Never edit directly; both get overwritten by CI whenever `plugins.json` changes.
- **`extract-plugin-packages.js`** — Flattens `plugins.json` (same recursive walk as the site's `SyncPluginsJsonJob`: `repo` overrides `package`, anything under a `collaborator` key splits off) into two flat arrays of `owner/repo` strings: `plugins-packages-owner.json` and `plugins-packages-collaborator.json`. These let `jeffersongoncalves.dev.br` diff against its last-synced copy and only import what's new, instead of re-dispatching every entry on every sync.
- **`plugins-packages-owner.json`** / **`plugins-packages-collaborator.json`** — Generated output. Never edit directly; regenerated by the pre-commit hook and by CI whenever `plugins.json` changes.
- **Ownership badge convention.** The generator appends " Contribution" after the title link for any package whose name does *not* start with `jeffersongoncalves` or `jeffersonsimaogoncalves` — keep this in mind when adding entries.

## Key Workflows

### Local: Pre-commit hook (Husky + lint-staged)
When `plugins.json` is staged, the pre-commit hook runs `update-plugins-compatibility.js` and `extract-plugin-packages.js`, then re-stages all three files. This ensures compatibility flags and the flat package lists are always current.

### CI: README generation (`.github/workflows/update-readme.yml`)
On push to `master` when `plugins.json` or `README_plugin.md` changes, daily at 12:30 UTC (refreshes Recent Posts) and on manual dispatch, a GitHub Action regenerates `README.md`/`AGENTS.md` and the two flat package-list files, and commits them.

### CI: awesome lists (`.github/workflows/update-awesome.yml`)
On push to `master` touching `plugins.json`/`awesome.js`, daily at 06:00 UTC, and on manual dispatch: runs `awesome.js` and pushes each `dist/<repo>/README.md` to `jeffersongoncalves/<repo>` with `secrets.PAT_TOKEN`. Adding a new `plugins.json` key = add a `LISTS` entry + create the repo (auto-init) first. Every awesome-* repo carries a `CLAUDE.md` (generated-list warning, data source, archiving steps; the workflow only overwrites `README.md`) — give a new one the same file, copied from a sibling with the key swapped, and no local machine paths (the repos are public).

### CI: JSON validation (`.github/workflows/validate-templates.yml`)
On PRs touching `plugins.json`, validates JSON syntax and required structure (all sections present, all entries have `title` and `package`).

### CI: Filakit notification (`.github/workflows/notify-filakit-rust.yml`)
On push to `master` when `plugins.json` changes, dispatches a `repository_dispatch` event (`update-starterkits`) to `jeffersongoncalves/filakit-rust`, which rebuilds its embedded starter kit list and releases a new patch version (filakit-cli, the PHP version, is archived).

## Commands

```bash
# Update Filament plugin compatibility flags from Packagist
pnpm run update:plugins

# Render README.md locally from README_plugin.md + plugins.json
pnpm run build:readme

# Regenerate the flat owner/collaborator package-list files
pnpm run build:packages

# Install dependencies
pnpm install
```

## Editing Guide

- To add/remove a package: edit `plugins.json`. `laravel` and `filament.plugins` entries need a `category` (see `CATEGORIES` in `awesome.js`; reuse the category of the `laravel-*`/`filament-*` sibling when there is one). To add a category, add it to `CATEGORIES` — its position there sets the display order. Filament entries should include `v3`/`v4`/`v5` flags (the pre-commit hook will refresh them from Packagist; if you bypass hooks, run `pnpm run update:plugins` manually).
- To change README layout/text: edit `README_plugin.md`, not `README.md`.
- To change how list rows are rendered (columns, ownership marker): edit `awesome.js`. Test locally with `pnpm run build:awesome` — output goes to `dist/<repo>/README.md` (gitignored). Profile summary: `update-readme.js` / `pnpm run build:readme`.
- `plugins.json` must pass validation (`.github/workflows/validate-templates.yml`): top-level keys `startkit`, `filament`, `laravel`, `laravelRust`, `laravelGo`, `laravelZero`, `cli`, `cliPython`, `cliGo`, `cliRust`, `cakephp`, `jetbrains`, `vscode`, `browserExtensions`, `obsidianPlugins`, `claudeCodePlugins`; `startkit` must have `featured` (array) + `legacy` (object of version arrays); `filament` must have `plugins`+`collaborator`; every entry needs `title` and `package`.
- To retire a version from `featured` into `legacy` (e.g. when v6 lands): move its entries into a new `legacy.v5` array in `plugins.json` — `awesome-filakit` picks up every `legacy.*` key automatically.

## Branch

- Default branch: `master`
- **`git pull` obrigatório antes de todo `git push`** — CI faz commit direto em `master` (README auto-gerado), então push sem pull antes pode divergir/rejeitar.
