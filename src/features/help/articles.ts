export type Article = {
  id: string;
  category: string;
  title: string;
  body: string;
};
export const articles: Article[] = [
  {
    id: "create-account",
    category: "Account & sign-in",
    title: "Create a local account",
    body: "Open Sign in and choose Create a local account. Enter a name, username, and password of at least eight characters. Keep the recovery code somewhere private.",
  },
  {
    id: "keep-me-signed-in",
    category: "Account & sign-in",
    title: "Stay signed in on this device",
    body: "Leave Keep me signed in checked when signing in or creating an account. The saved session expires after 30 days. Use Settings → About → Diagnostics to see where the session is stored.",
  },
  {
    id: "account-locked",
    category: "Account & sign-in",
    title: "Unlock a locked account",
    body: "Wait five minutes after five wrong passwords. Then try the correct password or use a recovery code. A local administrator can also assign a temporary password.",
  },
  {
    id: "switch-accounts",
    category: "Account & sign-in",
    title: "Switch between local accounts",
    body: "Open Settings → Account and select Switch account. Choose a recent account to fill its username and enter its password. Each account has its own progress.",
  },
  {
    id: "recovery-code",
    category: "Account & sign-in",
    title: "Reset a password with your recovery code",
    body: "From Sign in, choose Use a recovery code. Enter your username, the code, and a new password. Save the replacement code when it appears.",
  },
  {
    id: "resume",
    category: "Progress & backups",
    title: "Return to your last step",
    body: "Sign into the same account on this device. Open Home and use Resume lesson, or open the lesson from Tutorials. The app remembers the last step you visited.",
  },
  {
    id: "backup",
    category: "Progress & backups",
    title: "Make an encrypted progress backup",
    body: "Go to Settings → Account. Enter your current password and choose Back up my progress. Save the .gdqbackup file somewhere you can find it later.",
  },
  {
    id: "restore",
    category: "Progress & backups",
    title: "Restore progress on a different device",
    body: "Sign into the destination account, select the .gdqbackup file, and enter the password that protected the file. Restore replaces matching data in the destination account.",
  },
  {
    id: "after-uninstall",
    category: "Progress & backups",
    title: "What happens when I uninstall?",
    body: "An Android uninstall can remove private progress. Save a backup first. Debian package removal normally leaves your home-directory data intact.",
  },
  {
    id: "choose-path",
    category: "Lessons & knowledge checks",
    title: "Choose your first learning path",
    body: "Start with Unity 2D Starter Path, Godot Fundamentals, or Game Design Basics. Search or filter by engine. A Free badge means the path is available to guests and local accounts.",
  },
  {
    id: "lesson-check",
    category: "Lessons & knowledge checks",
    title: "Complete a lesson and its final quiz",
    body: "Work through the tasks in order. Complete the knowledge check to move ahead. Pass the final quiz with at least 70% to record lesson completion.",
  },
  {
    id: "glossary-help",
    category: "Lessons & knowledge checks",
    title: "Look up a term during a lesson",
    body: "Hover over an underlined term, focus it with the keyboard, or tap on a phone. Search the Glossary to find more terms.",
  },
  {
    id: "code-lab",
    category: "Code Lab",
    title: "Run checks on your Code Lab exercise",
    body: "Choose an engine and exercise, edit the starter script, and select Run checks. Review each rule marked as passed or failed. Use the Web Playground to see your JavaScript run in the canvas.",
  },
  {
    id: "snippets",
    category: "Code Lab",
    title: "Save or rename a script in My Code",
    body: "Enter a name in Code Lab and select Save to My Code. Open My Code to rename, copy, download, or remove a saved snippet.",
  },
  {
    id: "send-engine",
    category: "Code Lab",
    title: "Send code to an engine project",
    body: "On Windows or Linux, use Engine Connect to locate your editor and a project. In Code Lab select Send to Engine. The app keeps existing files and writes your new script into the linked project.",
  },
  {
    id: "rewards",
    category: "Rewards & gems",
    title: "Claim rewards and earn gems",
    body: "Open Rewards. Claim your daily check-in and finish lesson tasks to complete quests. Use the Gem Shop to spend your local balance.",
  },
  {
    id: "shop-themes",
    category: "Rewards & gems",
    title: "Use an unlocked Gem Shop theme",
    body: "Unlock the theme in Rewards, then open Settings → Appearance and choose the matching preset. Your unlock belongs to the current local account.",
  },
  {
    id: "hints",
    category: "Rewards & gems",
    title: "Get an exercise hint or see the solution",
    body: "In Code Lab, select a hint to spend the displayed gems. Run checks three times to unlock the solution.",
  },
  {
    id: "pro",
    category: "Creator Tier",
    title: "How Creator Tier access works offline",
    body: "Open Creator Tier and choose the demo upgrade. Testing access may already be enabled. Creator Tier opens advanced paths, the remaining Code Lab exercises, and more appearance options on this device.",
  },
  {
    id: "appearance",
    category: "Themes",
    title: "Change the app’s appearance",
    body: "Open Settings → Appearance to choose a preset, color mode, and text size. The change applies immediately and is saved for your account.",
  },
  {
    id: "custom-themes",
    category: "Themes",
    title: "Create or share a custom theme",
    body: "With Creator Tier, edit the custom theme colors and give your theme a name. Review the contrast warning before saving. Use Export theme to share a JSON file.",
  },
  {
    id: "admin",
    category: "Creator Tier",
    title: "Publish admin edits on this device",
    body: "Turn on Edit mode, make your changes, and Preview the draft. Select Publish to make the changes visible on this device. Export a content pack to move them elsewhere.",
  },
  {
    id: "debian-install",
    category: "Installing on Debian/Android",
    title: "Install the Debian package",
    body: "Download the package for your architecture. Open a terminal in the download folder and run sudo apt install ./app_VERSION_amd64.deb or choose the arm64 file. Search for Game Dev Learning in your applications menu.",
  },
  {
    id: "android-install",
    category: "Installing on Debian/Android",
    title: "Install an Android APK",
    body: "Open the APK from your file browser. If Android asks, allow that app to install unknown apps. Open the APK again and select Install. You can also use adb install -r with a connected device.",
  },
  {
    id: "android-invalid",
    category: "Installing on Debian/Android",
    title: "Fix “App not installed” or an invalid APK",
    body: "Download the complete APK again. Confirm it supports your Android version and processor. If an older build has a different signing key, export a progress backup before removing it.",
  },
  {
    id: "debian-keyring",
    category: "Installing on Debian/Android",
    title: "Use the app on Debian without a keyring",
    body: "The app first tries Secret Service. If unavailable, it stores the session token in an encrypted private file on your device. Open Diagnostics to see the storage method.",
  },
];
export const destinations = [
  ["Getting Started", "/help"],
  ["FAQ", "/help/faq"],
  ["Contact Support", "/help/contact"],
  ["Report a Bug", "/help/bug"],
  ["Keyboard Shortcuts", "/help/shortcuts"],
  ["About", "/help/about"],
] as const;
