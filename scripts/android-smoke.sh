#!/usr/bin/env bash
set -euo pipefail
mkdir -p proof
apk="$(find android-bundles -name '*-debug.apk' -print -quit)"
test -n "$apk"
adb install "$apk"
adb shell am start -W -a android.intent.action.MAIN -c android.intent.category.LAUNCHER -p com.gamedev.learning
for attempt in {1..20}; do
  if adb shell dumpsys activity activities | grep -E '(mResumedActivity|topResumedActivity).*com\.gamedev\.learning'; then
    adb exec-out screencap -p > proof/android-api34.png
    test -s proof/android-api34.png
    exit 0
  fi
  sleep 1
done
adb logcat -d -t 120
exit 1
