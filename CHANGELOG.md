# Changelog

## [Unreleased]

### A version column on the revisions table

- The `revisions` table every store creates has an optional column
  `version` (number): the version of the successor. Revisions without it
  stay valid; a store with the old table is extended when it opens.
### Tests before the build, not inside it

- `pnpm run build` runs the tests through `prebuild` instead of starting
  with `pnpm test`. `gg do publish` runs the tests itself, only where the
  checks have not passed for the released state, builds with
  `--config.enable-pre-post-scripts=false` and uploads with
  `--ignore-scripts`, so a release no longer runs the whole test suite a
  second time after the merge.

### Built on the newest `@rljson` packages

- `@rljson/validate` is the newest
  releases, all on `@rljson/rljson` 0.0.92, so an application that uses
  this package gets one copy of each.
- `pnpm run lint` type-checks first (`tsc --noEmit`): a type error fails
  the lint, and with it the commit check.

### The rljson DNA 0.4.0: docs language first, no prompts hook

- `@rljson/dna-rljson` 0.4.0, on dna-gg 2.0: the guides and templates of the
  DNA live in `doc/en/`, `doc/de/` and `doc/fa/`. The Claude Code hook that
  would keep every prompt in a project management repo is gone, with
  `.claude/hooks` and `.claude/settings.json`. New are the architecture guide
  and the `/gg-review-architecture` skill.
- The own documentation follows: `doc/<file>` to `doc/en/<file>`. The links
  point to the new places.

## [0.0.88]

### CLAUDE.md keeps this repo's own rules

- The rules every rljson repo shares (coverage, pinning, docs, releases,
  reviews) come with the rljson DNA: `doc/guides/rljson-guide.md` and
  `doc/guides/for-ai/rljson-review-guide.md`. `CLAUDE.md` no longer repeats
  them and no longer describes the old `gg one` workflow.

## [0.0.86]

### Developed in gg tickets

- **Developed in gg tickets.** The rljson DNA (`@rljson/dna-rljson`) is raised to gg's current workflow: the `/gg-*` skills, the development guide and the quick check.
- **Pull requests are checked by the quick check** (`gg one did commit`: every commit went through gg's local lint, tests and coverage). `Build and Test` runs on `main` after the merge.
- **`install-conformance-tests.js`** takes the conformance tests from a linked sibling checkout, which has no `dist/`, by running that checkout's `deploy-conformance-tests.js`.
- **`tsconfig.json` lists `node` in `types`:** TypeScript 6 includes no `@types` by default.
- **Dependencies raised to their newest versions** (TypeScript 6 among them).

### Releases go through gg

**What changed for contributors.** The CI no longer publishes:
`.github/workflows/publish.yml` is disabled, and a release happens only when
the owner runs `gg one do publish`, which merges first and uploads only what
`main` holds (`--merge-only` merges without a release). CLAUDE.md describes
the whole workflow through gg — `gg one do create ticket`, `gg one do
commit`, `gg one do push`, `gg one do publish`. The scripts gg replaces —
`create-branch.js`, `push-branch.js`, `wait-for-pr.js`, `publish-to-npm.js`,
`add-version-tag.js` — are removed.

## [0.0.1]

Initial commit.
