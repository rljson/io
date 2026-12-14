<!--
@license
Copyright (c) rljson

Use of this source code is governed by terms that can be
found in the LICENSE file in the root of this package.
-->

# Run the Tests in Prebuild Instead of in Build

## Motivation

- Until now, `pnpm run build` started with `pnpm test`. Every build ran the
  whole test suite, coverage and lint included, before Vite and `tsc` even
  began.
- That is fine for a developer who types `pnpm run build` by hand. It is
  not fine for a release: the tests had already passed in the checks, and
  the build ran them a second time after the merge.
- The test suite of this repo is not small. Running it twice per release
  costs minutes and gives no new information.
- The goal: keep the safety of "build means tested" for daily work, but let
  a release tool build without the tests when it has already run them.

## Strategy

- Move the test call out of the `build` script into its own `prebuild`
  script.
- pnpm runs `prebuild` automatically before `build`, so a plain
  `pnpm run build` behaves exactly as before.
- A caller that wants only the build can switch off the pre and post
  scripts with `--config.enable-pre-post-scripts=false`.
- An upload with `--ignore-scripts` skips `prepublishOnly`, so it does not
  start a build (and with it the tests) once more.
- Leave the `test` script itself untouched.

```mermaid
flowchart LR
  A[pnpm run build] --> B[prebuild: pnpm run test]
  B --> C[build: vite, tsc, copy scripts]
  D[build without pre/post scripts] --> C
```

## Implementation 1: Split the build script

- `package.json` gets a new script `"prebuild": "pnpm run test"`.
- The `build` script loses its leading `pnpm test &&`. It now only runs
  `pnpm vite build`, `tsc`, copies the README and `src/example.ts` into
  `dist` and deploys the conformance tests.
- `test` still runs Vitest with coverage, without file parallelism, and
  then `pnpm run lint`.
- `prepublishOnly` still calls `pnpm run build`, so a plain `pnpm publish`
  stays tested.

## Implementation 2: How a release uses it

- `gg do publish` runs the tests itself, and only where the checks have
  not yet passed for the state that gets released.
- It then builds with `--config.enable-pre-post-scripts=false`, so
  `prebuild` and with it the test suite are skipped.
- It uploads with `--ignore-scripts`, so `prepublishOnly` does not trigger
  a second build.
- Result: a release no longer runs the whole test suite a second time
  after the merge.

## Implementation 3: Changelog

- The `[Unreleased]` section of `CHANGELOG.md` has a new entry
  "Tests before the build, not inside it" that explains the split and the
  flags a release uses.

## Open Points

- Anyone who builds with pre and post scripts switched off gets an
  untested build. That is on purpose, but it is now the caller's job to
  make sure the tests have passed.
- Other scripts that depend on the build being tested (for example
  `prepublishOnly`) still rely on `prebuild`. If pre and post scripts are
  switched off globally in a local pnpm config, they lose that guard too.
- No behaviour of the library itself changed: this ticket only touches the
  build scripts and the changelog.
