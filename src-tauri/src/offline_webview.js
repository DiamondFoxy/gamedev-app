(() => {
  if (window.parent !== window || !navigator.serviceWorker) return;
  const versionKey = "installed-app-cache-cleanup-040";
  if (sessionStorage.getItem(versionKey)) return;
  navigator.serviceWorker
    .getRegistrations()
    .then(async (registrations) => {
      const controlled = Boolean(navigator.serviceWorker.controller);
      if (!controlled && registrations.length === 0) return;
      await Promise.all(
        registrations.map((registration) => registration.unregister()),
      );
      sessionStorage.setItem(versionKey, "1");
      const current = new URL(location.href);
      current.searchParams.set("_native", "040");
      location.replace(current.toString());
    })
    .catch(() => {
      // Unsupported or restricted WebViews still use the bundled app.
    });
})();
