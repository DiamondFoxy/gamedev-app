import { invoke, isTauri } from "@tauri-apps/api/core";
import { useEffect } from "react";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { useSession } from "../account/session";
import {
  toggleStep,
  useLearningResults,
  useStructuredItem,
} from "../learning/structured-content";
import { useEntitlementRole } from "../pro/entitlement";
import { hasFeature, planName } from "../pro/plans";
import { platform } from "../pro/platform";
import { useRewards } from "../rewards/service";

import { bridgeSnapshot, type PluginEngine } from "./bridge-snapshot";

export { bridgeSnapshot, engineTask, pluginEngines } from "./bridge-snapshot";
export type { PluginEngine } from "./bridge-snapshot";

export type BridgeClient = { engine: string; project: string; seen: number };
type BridgeStatus = {
  port: number;
  now: number;
  clients: BridgeClient[];
  checks: {
    item: string;
    engine: PluginEngine;
    step: number;
    checked: boolean;
  }[];
};

/** The task the learner opened last; the plugins show it. */
export const useBridgeItem = create<{ id?: string }>()(
  persist(() => ({}), {
    name: "gamedev:engine-bridge-item",
    storage: createJSONStorage(() => localStorage),
  }),
);
export const rememberBridgeItem = (id: string) =>
  useBridgeItem.setState({ id });

/** Plugins seen in the last 20 seconds, for Engine Connect. */
export const useBridgeClients = create<{ clients: BridgeClient[] }>(() => ({
  clients: [],
}));
export const connectedClient = (clients: BridgeClient[], engine: string) =>
  clients.find((client) => client.engine === engine);

/** Keeps the plugins' view current and applies steps ticked in the editor. */
export function useEngineBridge() {
  const enabled = isTauri() && platform === "desktop";
  const role = useEntitlementRole();
  const name = useSession((state) => state.user?.name ?? "Guest");
  const results = useLearningResults((state) => state.items);
  const id = useBridgeItem((state) => state.id);
  const item = useStructuredItem(enabled ? id : undefined).item;
  const { state, config } = useRewards();
  const level = Math.floor(state.xp / Math.max(1, config.rules.level_xp)) + 1;
  const allowed = hasFeature(role, "enginePlugin");
  useEffect(() => {
    if (!enabled) return;
    const snapshot = bridgeSnapshot({
      name,
      plan: planName(role),
      allowed,
      level,
      xp: state.xp,
      gems: state.gems,
      results,
      item,
    });
    const timer = window.setTimeout(() => {
      void invoke("engine_bridge_publish", { snapshot }).catch(() => undefined);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [
    enabled,
    name,
    role,
    allowed,
    level,
    state.xp,
    state.gems,
    results,
    item,
  ]);
  useEffect(() => {
    if (!enabled) return;
    const poll = () =>
      void invoke<BridgeStatus>("engine_bridge_status")
        .then((status) => {
          for (const check of status.checks)
            toggleStep(check.item, check.engine, check.step, check.checked);
          useBridgeClients.setState({
            clients: status.clients.filter(
              (client) => status.now - client.seen <= 20,
            ),
          });
        })
        .catch(() => undefined);
    poll();
    const timer = window.setInterval(poll, 2000);
    return () => window.clearInterval(timer);
  }, [enabled]);
}
