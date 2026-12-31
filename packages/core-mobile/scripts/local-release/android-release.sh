#!/usr/bin/env bash
# Local stand-in for the Bitrise `android` / `android-internal` workflows.
# Builds the release AAB and signs it with the Play upload key; the upload to Play Console is manual.
# Expects the keystore at ~/core-signing/core-upload.jks and its password in the login keychain
# under the service name core-android-upload-key.
#
# Usage (from packages/core-mobile, on a clean checkout of the release tag):
#   scripts/local-release/android-release.sh <internal|external> <version> <build-number> [--skip-install]
set -euo pipefail

usage() {
  echo "usage: $0 <internal|external> <version> <build-number> [--skip-install]" >&2
  exit 1
}
die() { echo "error: $*" >&2; exit 1; }

[[ $# -ge 3 ]] || usage
FLAVOR=$1 VERSION=$2 BUILD_NUMBER=$3
shift 3
SKIP_INSTALL=false
for arg in "$@"; do
  case $arg in
    --skip-install) SKIP_INSTALL=true ;;
    *) usage ;;
  esac
done

KEYSTORE=${KEYSTORE:-$HOME/core-signing/core-upload.jks}
KEY_ALIAS=upload
case $FLAVOR in
  internal) VARIANT=InternalRelease ENV_FILE=.env.internal GOOGLE_SERVICES=google-services.json.internal APP_ID=com.avaxwallet.internal ;;
  external) VARIANT=ExternalRelease ENV_FILE=.env.production GOOGLE_SERVICES=google-services.json.external APP_ID=com.avaxwallet ;;
  *) usage ;;
esac

cd "$(dirname "$0")/../.."

[[ $VERSION =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || die "version must be X.Y.Z, got '$VERSION'"
[[ $BUILD_NUMBER =~ ^[0-9]+$ ]] || die "build number must be an integer, got '$BUILD_NUMBER'"
[[ -z $(git status --porcelain --untracked-files=no) ]] || die "tracked files are modified; build from a clean checkout of the release tag"
[[ -f $ENV_FILE && -f $GOOGLE_SERVICES ]] || die "$ENV_FILE or $GOOGLE_SERVICES missing; fetch them with scripts/getEnvs.sh and scripts/getGoogleServices.sh"
[[ -f $KEYSTORE ]] || die "upload keystore not found at $KEYSTORE"
KSPASS=$(security find-generic-password -s core-android-upload-key -w 2>/dev/null) ||
  die "no keychain item 'core-android-upload-key'; add it with: security add-generic-password -a \"\$USER\" -s core-android-upload-key -w"
JAVA_HOME=$(/usr/libexec/java_home -v 17) || die "Java 17 not installed"
export JAVA_HOME
[[ $(node -v) == v20.* ]] || echo "warning: node $(node -v); Bitrise built with 20.19" >&2

echo "==> $APP_ID $VERSION ($BUILD_NUMBER) from $(git describe --tags --always)"

cp "$ENV_FILE" .env
cp "$GOOGLE_SERVICES" android/app/google-services.json

if [[ $SKIP_INSTALL == false ]]; then
  # Pinned yarn release, not `yarn`: the Socket Firewall shim on PATH does not run in every shell.
  (cd ../.. && node .yarn/releases/yarn-3.6.4.cjs install --immutable && node .yarn/releases/yarn-3.6.4.cjs setup)
fi

# Mirrors Bitrise's change-android-versioncode-and-versionname step; reverted on exit so the checkout stays clean.
sed -i '' \
  -e "s/versionCode rootProject.ext.appBuildNumber/versionCode $BUILD_NUMBER/" \
  -e "s/versionName rootProject.ext.appVersionName/versionName \"$VERSION\"/" \
  android/app/build.gradle
trap 'git checkout -- android/app/build.gradle' EXIT
grep -q "versionCode $BUILD_NUMBER" android/app/build.gradle || die "could not set versionCode in android/app/build.gradle"

OUT=build/local-release/$APP_ID-$VERSION-$BUILD_NUMBER
mkdir -p "$OUT"

# CI=true turns on R8 minification (android/app/build.gradle), as it was on Bitrise. The ABI list
# matches @avalabs/crypto-nitro's abiFilters; other ABIs fail to link.
echo "==> building bundle$VARIANT (log: $OUT/gradle.log)"
(cd android && CI=true ./gradlew "bundle$VARIANT" -PreactNativeArchitectures=arm64-v8a,x86_64 --no-daemon) >"$OUT/gradle.log" 2>&1 ||
  { tail -40 "$OUT/gradle.log"; die "gradle build failed, see $OUT/gradle.log"; }

FLAVOR_DIR=$(tr '[:upper:]' '[:lower:]' <<<"${VARIANT:0:1}")${VARIANT:1}
UNSIGNED=android/app/build/outputs/bundle/$FLAVOR_DIR/app-$FLAVOR-release.aab
[[ -f $UNSIGNED ]] || die "expected bundle not found at $UNSIGNED"
SIGNED=$OUT/$APP_ID-$VERSION-$BUILD_NUMBER.aab

echo "==> signing with upload key"
# KSPASS is deliberately not exported: only jarsigner gets it, not yarn/gradle subprocesses.
KSPASS=$KSPASS jarsigner -keystore "$KEYSTORE" -storepass:env KSPASS -keypass:env KSPASS \
  -sigalg SHA256withRSA -digestalg SHA-256 -signedjar "$SIGNED" "$UNSIGNED" "$KEY_ALIAS" >"$OUT/sign.log" 2>&1 ||
  { cat "$OUT/sign.log"; die "signing failed"; }
jarsigner -verify "$SIGNED" >/dev/null || die "signature does not verify"
keytool -printcert -jarfile "$SIGNED" | grep -m1 'SHA256:'

echo "==> aab: $SIGNED"
echo "==> upload it in Play Console: Test and release > Testing > Internal testing > Create new release ($APP_ID)"
