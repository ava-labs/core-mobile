# Release

## Pipeline

Bitrise builds, signs and uploads the iOS and Android apps. Releases reach users through the stores only. The app has no over-the-air updates.

```mermaid
flowchart TD
    A["PR to main"] --> B["GitHub Actions: install, lint, tsc, test:coverage"]
    C["Bitrise run: version from release/X.Y.Z branch or X.Y.Z-rcN tag"] --> D["Build, sign, upload"]
    D --> E["iOS: App Store Connect and TestFlight"]
    D --> F["Android: Google Play internal track"]
    E --> G["Manual: external TestFlight groups, submit for review"]
    F --> H["Manual: promote internal to Production"]
```

Triggers for Bitrise builds are set in the Bitrise UI. `bitrise.yml` does not define them.

## Versioning

- The version comes from the branch or tag. A `release/X.Y.Z` branch or an `X.Y.Z-rcN` tag gives `X.Y.Z`. Other refs give `0.0.0` (`packages/core-mobile/scripts/bitrise/getAppVersion.sh`).
- The repository keeps placeholder version values.
- On iOS the build number is `$BITRISE_BUILD_NUMBER`. On Android it is computed in `packages/core-mobile/scripts/bitrise/getBuildNumber.sh`.

## Workflows

| Workflow                           | Purpose                                                 |
| ---------------------------------- | ------------------------------------------------------- |
| `android`                          | External release build for Google Play.                 |
| `android-internal`                 | Internal release build.                                 |
| `ios`                              | Release build, scheme `AvaxWallet`.                     |
| `ios-internal`                     | Internal build, scheme `AvaxWalletInternal`.            |
| `*-internal-e2e`                   | Internal builds for E2E runs.                           |
| `aws-{android,ios}-regression-test` | Appium regression tests on AWS Device Farm.            |
| `aws-{android,ios}-seedless-transactions-test` | Appium seedless transaction tests on AWS Device Farm. |

## Build environment

- Env files and Google services files are in AWS Secrets Manager under `core/dev/mobile/.env.*`.
- The manual GitHub workflow `bitrise-envs-sync.yml` pushes them to Bitrise.
- `packages/core-mobile/scripts/bitrise/setEnv.sh` copies `.env.{production|internal}[.e2e]` to `.env`. It also picks the internal or external Google services files.

## Local builds

While Bitrise is offline, `packages/core-mobile/scripts/local-release/` builds release artifacts on a developer machine from a clean checkout of the release tag.

- `android-release.sh <internal|external> <version> <build-number>` builds the AAB and signs it with the Play upload key. The keystore is read from `~/core-signing/core-upload.jks` and its password from the login keychain (`core-android-upload-key`). The upload to Play Console is manual.
- `ios-release.sh <internal|external> <version> <build-number> [--upload]` archives and exports with the local Apple Distribution certificate and provisioning profiles. `--upload` sends the build to App Store Connect after a confirmation prompt.
- Both scripts expect the env and Google services files fetched by `scripts/getEnvs.sh` and `scripts/getGoogleServices.sh`.

### Internal builds for QA

QA tests internal builds through TestFlight on iOS and the Play Console internal testing track on Android. Run the scripts with `internal` from `packages/core-mobile`, on a clean checkout of the tag:

```bash
scripts/local-release/ios-release.sh internal <version> <build-number> --upload
scripts/local-release/android-release.sh internal <version> <build-number>
```

- iOS builds scheme `AvaxWalletInternal` (`org.avalabs.avaxwallet.internal`). `--upload` sends it to App Store Connect, and it appears in TestFlight once processing finishes.
- Android builds `com.avaxwallet.internal`. Upload the signed AAB it prints to Play Console under Test and release > Testing > Internal testing.
- Internal builds need `.env.internal` and the internal Google services files (`yarn envs`). The first iOS run also needs "Local AppStore" provisioning profiles for the internal app and its notification service extension.

The version and build number are passed by hand, so check them before building:

- The build number must be higher than the last one uploaded for that app. The stores reject a lower or repeated number on upload, so a mistake costs a rebuild rather than a bad release. Find it in the TestFlight tab in App Store Connect (iOS) or the release dashboard in Play Console (Android).
- Keep Android one higher than iOS for the same build, as Bitrise did.
- Use the version from the `X.Y.Z-rcN` tag you are building.

Only James and Gergely currently have the signing keys needed for local builds (the Android upload keystore and the Apple Distribution certificate), so only they can cut a release this way.

This is temporary. We plan to move release builds to a self-hosted runner on an on-prem Mac mini, which will replace the local scripts.

## Checks on pull requests

GitHub Actions runs `mobile-pr.yml` on PRs to `main`. It runs `yarn install --immutable`, `yarn setup` with `APP_ENV=ci`, `yarn lint --quiet`, `yarn tsc` and `yarn test:coverage`. `mobile-pr-coverage-report.yml` and `codeql-analysis.yml` also run. E2E runs only on Bitrise.

## Store steps

Manual store steps: see [release process](https://github.com/ava-labs/core-mobile/blob/main/packages/core-mobile/docs/release_process.md).
