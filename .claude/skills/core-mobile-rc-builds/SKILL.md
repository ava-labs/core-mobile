---
name: core-mobile-rc-builds
description: Use when cutting, re-cutting, or re-firing a Core Mobile RC (release candidate) build on Bitrise — including when a commit just merged to main and you want it included in the current RC without bumping to a new -rcN
version: 1.0.0
---

## How RC versioning actually works

Bitrise derives the build's version purely from the git ref, via
`packages/core-mobile/scripts/bitrise/getAppVersion.sh` (runs in the `_set-version`
workflow in `bitrise.yml`):

- If `BITRISE_GIT_BRANCH` matches `release/*`, version = the part after `release/`.
- Else if `BITRISE_GIT_TAG` contains `rc`, version = the tag split on `-`, first
  segment only. So both `1.0.40-rc1` and `1.0.40-rc2` produce the exact same
  `APP_VERSION` = `1.0.40`.
- `BUILD_NUMBER` comes from Bitrise's own auto-incrementing `BITRISE_BUILD_NUMBER`
  (offset +1 for Android vs iOS), not from the rc suffix.

**Key implication:** the `-rcN` suffix is just a label on the git tag for human/CI
tracking. It has no effect on the actual app version or build number. There is no
versioning reason you must bump to `-rc2` just because main moved.

## Normal RC cut

```bash
git fetch origin main --tags
git tag <version>-rc1 origin/main   # e.g. 1.0.40-rc1
git push origin <version>-rc1
```

Pushing the tag triggers the Bitrise RC pipeline (tag-push trigger is configured in
the Bitrise dashboard, not in `bitrise.yml`). If a later commit needs its own
distinct RC, cut `-rc2`, `-rc3`, etc. the same way.

## Re-firing the same RC after one more merge (no new rcN)

Scenario: you cut `<version>-rc1`, then merged one more fix to `main`, and you want
that fix in the RC build but do **not** want to mint `-rc2`.

Since the version string doesn't encode the rc number distinctly, just move the
existing tag to the new main tip and force-push it:

```bash
git fetch origin main --tags
git tag -f <version>-rc1 origin/main     # e.g. git tag -f 1.0.40-rc1 origin/main
git push --force origin <version>-rc1
```

This retriggers the pipeline under the same tag name, off the new commit. Confirm
with whoever owns the release before doing this — force-pushing a tag rewrites a
published ref, and anyone else relying on the old `<version>-rc1` commit (e.g. a
build already in flight, or someone who pulled the tag locally) needs to know it moved.

If Bitrise doesn't auto-trigger on the tag push, start the build manually and make
sure it's pointed at the tag `<version>-rc1`, not the `main` branch — triggering off
the branch means `BITRISE_GIT_TAG` is empty and `getAppVersion.sh` falls through to
`version="0.0.0"`.

## Quick reference

| Situation | Command |
|---|---|
| Check what commit a tag points to | `git log -1 --format="%H %s" <tag>` |
| Check if main has moved past the tag | `git rev-list --count <tag>..origin/main` |
| Cut a new RC | `git tag <version>-rcN origin/main && git push origin <version>-rcN` |
| Re-fire same RC after a merge | `git tag -f <version>-rc1 origin/main && git push --force origin <version>-rc1` |
