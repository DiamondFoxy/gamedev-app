import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { backend, checked } from "../../services/supabase";
import {
  usePreferences,
  defaults,
  type Preferences,
} from "../../lib/preferences";
import { enqueue, useDeviceSync } from "../../lib/sync";

export function usePreferenceSync(owner?: string) {
  const queue = useDeviceSync((state) => state.queue);
  const preferences = useQuery({
    queryKey: ["account-preferences", owner],
    enabled: Boolean(owner),
    refetchInterval: 60000,
    queryFn: () =>
      checked(
        backend().from("account_preferences").select("field,value,updated_at"),
      ),
  });
  const hydrated = usePreferences((s) => s.hydrated);
  useEffect(() => {
    if (!owner || !hydrated || !preferences.data) return;
    const overlay: Record<string, unknown> = {};
    for (const row of preferences.data) {
      if (!Object.hasOwn(defaults, row.field)) continue;
      const example = defaults[row.field as keyof Preferences];
      if (
        Array.isArray(example)
          ? !Array.isArray(row.value) ||
            row.value.some((item: unknown) => typeof item !== "string")
          : typeof row.value !== typeof example
      )
        continue;
      if (
        queue.some(
          (item) =>
            item.owner === owner &&
            !item.failure &&
            item.kind === "preference" &&
            item.value.field_key === row.field &&
            item.value.changed_at >= row.updated_at,
        )
      )
        continue;
      overlay[row.field] = row.value;
    }
    usePreferences.getState().applyRemote(overlay);
  }, [owner, hydrated, preferences.data, queue]);
  useEffect(() => {
    if (!owner) return;
    usePreferences.setState({
      onChange: (patch) => {
        const stamp = new Date().toISOString();
        for (const [key, value] of Object.entries(patch)) {
          enqueue(owner, {
            kind: "preference",
            value: { field_key: key, field_value: value, changed_at: stamp },
          });
        }
      },
    });
    return () => {
      usePreferences.setState({ onChange: undefined });
    };
  }, [owner]);
}
