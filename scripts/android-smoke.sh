#!/usr/bin/env bash
set -euo pipefail
mkdir -p proof
apk="$(find android-bundles -name '*-debug.apk' -print -quit)"
test -n "$apk"
aapt="$(find "$ANDROID_HOME/build-tools" -type f -name aapt | sort -V | tail -1)"
test -x "$aapt"
metadata="$("$aapt" dump badging "$apk")"
package="$(sed -n "s/^package: name='\([^']*\)'.*/\1/p" <<<"$metadata")"
activity="$(sed -n "s/^launchable-activity: name='\([^']*\)'.*/\1/p" <<<"$metadata")"
test -n "$package"
test -n "$activity"
adb install "$apk"
adb shell am start -W -n "$package/$activity"
for attempt in {1..20}; do
  if adb shell dumpsys activity activities | grep -E '(mResumedActivity|topResumedActivity)' | grep -F "$package/"; then
    adb exec-out screencap -p > proof/android-api34.png
    test -s proof/android-api34.png
    exit 0
  fi
  sleep 1
done
adb logcat -d -t 120
exit 1
