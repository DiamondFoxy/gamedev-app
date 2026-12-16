#!/usr/bin/env bash
set -euo pipefail
mkdir -p proof

dump() {
  adb shell uiautomator dump /sdcard/gamedev-window.xml >/dev/null 2>&1 || true
  adb shell cat /sdcard/gamedev-window.xml
}
# Taps the first on-screen element whose text or description matches.
tap() {
  local bounds
  bounds="$(dump | grep -oE "(text|content-desc)=\"$1\"[^>]*bounds=\"\[[0-9]+,[0-9]+\]\[[0-9]+,[0-9]+\]\"" | head -1 | grep -oE '[0-9]+' | tail -4 | tr '\n' ' ')"
  [ -n "$bounds" ] || return 1
  read -r x1 y1 x2 y2 <<<"$bounds"
  adb shell input tap $(((x1 + x2) / 2)) $(((y1 + y2) / 2))
}
wait_for() {
  for _ in {1..30}; do
    if dump | grep -Eq "$1"; then return 0; fi
    sleep 1
  done
  echo "Did not find: $1"
  return 1
}
# Opens Chapters from the app menu, then a chapter, and checks the new layout.
check_chapters() {
  tap "Continue as guest" || true
  tap "Skip guide" || true
  sleep 1
  tap "Chapters" || { tap "More"; sleep 2; tap "Chapters"; }
  wait_for 'Chapter 1'
  wait_for 'Your first 2D game'
  adb exec-out screencap -p > proof/android-chapters.png
  tap "Start chapter.*" || tap "Start chapter"
  wait_for 'Game idea and loop'
  wait_for 'Unity 6 LTS'
  wait_for 'WHAT TO DO'
  adb exec-out screencap -p > proof/android-chapter-section.png
  echo "Chapters, sections and the engine menu open on Android"
}
apk="$(find android-bundles -name 'app_*.apk' ! -name '*-debug.apk' ! -name '*_*_*.apk' -print -quit)"
if [ -z "$apk" ]; then apk="$(find android-bundles -name '*-debug.apk' -print -quit)"; fi
test -n "$apk"
aapt="$(find "$ANDROID_HOME/build-tools" -type f -name aapt | sort -V | tail -1)"
test -x "$aapt"
metadata="$("$aapt" dump badging "$apk")"
package="$(sed -n "s/^package: name='\([^']*\)'.*/\1/p" <<<"$metadata")"
activity="$(sed -n "s/^launchable-activity: name='\([^']*\)'.*/\1/p" <<<"$metadata")"
test -n "$package"
test -n "$activity"
# The APK must carry the lesson pictures, videos and illustrations.
assets="$(unzip -l "$apk")"
for file in learning/art/chapter-2d.svg learning/art/term-variable.svg learning/unity/u5-play.jpg learning/video/unreal-crate-blocks.mp4; do
  if ! grep -q "$file" <<<"$assets"; then echo "APK is missing $file"; exit 1; fi
done
echo "APK carries $(grep -c 'learning/art/' <<<"$assets") illustrations"
adb install "$apk"
adb shell input keyevent KEYCODE_WAKEUP
adb shell wm dismiss-keyguard
adb shell am start -W -n "$package/$activity"
for attempt in {1..50}; do
  if adb shell dumpsys activity activities | grep -E '(mResumedActivity|topResumedActivity)' | grep -F "$package/"; then
    if adb shell uiautomator dump /sdcard/gamedev-window.xml >/dev/null &&
       adb shell cat /sdcard/gamedev-window.xml | grep -Eq '(Welcome|Tutorials|Try it now|Search the app|Continue as guest|Create the first admin account)'; then
      adb exec-out screencap -p > proof/android-api34.png
      test -s proof/android-api34.png
      check_chapters
      exit 0
    fi
  fi
  sleep 1
done
adb exec-out screencap -p > proof/android-not-ready.png || true
adb shell cat /sdcard/gamedev-window.xml > proof/window.xml || true
adb shell dumpsys activity activities > proof/activities.txt || true
pid="$(adb shell pidof -s "$package" | tr -d '\r')"
if [ -n "$pid" ]; then
  adb logcat -d --pid="$pid" > proof/app-logcat.txt || true
fi
adb logcat -d -t 120
exit 1
