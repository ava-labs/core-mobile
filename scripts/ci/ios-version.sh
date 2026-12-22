#!/usr/bin/env bash
# Replaces scripts/bitrise/getAppVersion.sh + getBuildNumber.sh (iOS).
#   ios-version.sh print   -> prints APP_VERSION and BUILD_NUMBER, and appends to $GITHUB_ENV if set
#   ios-version.sh apply   -> same, then sets them in the Xcode project with agvtool (macOS only)
#
# APP_VERSION  : branch release/<v>  -> <v>;  tag containing "rc" -> part before first "-" (leading v stripped);
#                tag v<x.y.z>        -> x.y.z;  anything else     -> 0.0.0   (same rules as Bitrise)
# BUILD_NUMBER : GITHUB_RUN_NUMBER + IOS_BUILD_NUMBER_OFFSET. App Store Connect needs it strictly above the
#                last Bitrise upload, so set the repo variable IOS_BUILD_NUMBER_OFFSET >= last Bitrise iOS number.
#                run_number counts per workflow FILE: keep every iOS upload in ios-release.yml.
set -euo pipefail
mode=${1:-print}
ref_name=${GITHUB_REF_NAME:-}
ref_type=${GITHUB_REF_TYPE:-}

version=0.0.0
if [[ $ref_type == branch && $ref_name == release/* ]]; then
  version=${ref_name#release/}
elif [[ $ref_type == tag ]]; then
  t=${ref_name#v}
  version=${t%%-*}
fi
[[ $version =~ ^[0-9]+(\.[0-9]+){0,2}$ ]] || { echo "bad version '$version' from $ref_type $ref_name" >&2; exit 1; }

: "${GITHUB_RUN_NUMBER:?}"; : "${IOS_BUILD_NUMBER_OFFSET:?set the repo variable IOS_BUILD_NUMBER_OFFSET}"
[[ $IOS_BUILD_NUMBER_OFFSET =~ ^[0-9]+$ ]] || { echo "IOS_BUILD_NUMBER_OFFSET must be an integer" >&2; exit 1; }
build=$(( GITHUB_RUN_NUMBER + IOS_BUILD_NUMBER_OFFSET ))

echo "APP_VERSION=$version"; echo "BUILD_NUMBER=$build"
if [[ -n ${GITHUB_ENV:-} ]]; then { echo "APP_VERSION=$version"; echo "BUILD_NUMBER=$build"; } >> "$GITHUB_ENV"; fi

if [[ $mode == apply ]]; then
  cd "$(dirname "$0")/../../packages/core-mobile/ios"
  xcrun agvtool new-version -all "$build"
  xcrun agvtool new-marketing-version "$version"
fi
