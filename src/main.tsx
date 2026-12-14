import { restoreAccountBeforeLaunch } from "./features/account/session";
import { isTauri } from "@tauri-apps/api/core";
import React, { useEffect } from "react";
import { createRoot } from "react-dom/client";
import { HashRouter, useNavigate } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-600.css";
import "@fontsource/poppins/latin-600.css";
import "@fontsource/poppins/latin-700.css";
import "./styles.css";
import "./studio.css";
import "@fontsource/opendyslexic/400.css";
import "./appearance.css";
import "./help.css";
import "./reference.css";
import { App } from "./App";
if (
  !isTauri() &&
  import.meta.env.PROD &&
  location.protocol !== "file:" &&
  "serviceWorker" in navigator
) {
  void navigator.serviceWorker
    .register(import.meta.env.BASE_URL + "sw.js")
    .catch((error) =>
      console.warn("Could not install offline web cache.", error),
    );
}
const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 30000 } },
});
let launched = false;
function Bootstrap() {
  const navigate = useNavigate();
  useEffect(() => {
    if (launched) return;
    launched = true;
    const go = (route: string) => navigate(route, { replace: true });
    void restoreAccountBeforeLaunch(go)
      .then(async () => {
        if (!import.meta.env.VITE_RELAY_URL) return;
        const { initializeSocialReturns } =
          await import("./features/account/social-flow");
        await initializeSocialReturns(go);
      })
      .catch(console.warn);
  }, [navigate]);
  return <App />;
}
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <HashRouter>
        <Bootstrap />
      </HashRouter>
    </QueryClientProvider>
  </React.StrictMode>,
);
