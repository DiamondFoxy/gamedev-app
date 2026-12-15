import { useQuery, useQueryClient } from "@tanstack/react-query";
import { backend, checked } from "../../services/supabase";
import type { Lesson, Path, Term } from "../learning/model";
import type { RewardConfig } from "../rewards/model";

export type EditablePath = Omit<Path, "lessons">;
export type ConfigData = {
  branding: {
    name: string;
    tagline: string;
    logo: string;
    icon: string;
    hero: string;
  };
  app: {
    maintenance: boolean;
    announcement: string;
    minimumVersion?: string;
    androidRelease?: { version: string; url: string };
  };
  pricing: {
    weekly?: number;
    monthly: number;
    yearly: number;
    currency: string;
  };
  rewards: RewardConfig;
  assets: {
    unity_starter: string;
    unreal_starter: string;
    unity_helper: string;
    unreal_helper: string;
    godot_starter: string;
    godot_helper: string;
  };
};
export type User = {
  id: string;
  email: string;
  display_name: string;
  role: "free" | "plus" | "pro" | "admin";
};
export type Summary = {
  users: number;
  subscribers: number;
  completed: number;
  revenue: Record<string, number>;
  chart: { date: string; count: number }[];
};
export type Dataset = {
  paths: EditablePath[];
  lessons: Lesson[];
  glossary: Term[];
  settings: ConfigData;
};
export function useAdmin() {
  return useQuery({
    queryKey: ["admin", "content"],
    queryFn: async () => {
      const api = backend();
      const [paths, lessons, terms, settings] = await Promise.all([
        checked(api.from("paths").select().order("position").order("id")),
        checked(api.from("lessons").select().order("position").order("id")),
        checked(api.from("glossary").select().order("term")),
        checked(api.from("app_settings").select("id,value")),
      ]);
      return {
        paths: paths ?? [],
        lessons: lessons ?? [],
        glossary: terms ?? [],
        settings: {
          assets: {
            unity_starter: "",
            unreal_starter: "",
            unity_helper: "",
            unreal_helper: "",
            godot_starter: "",
            godot_helper: "",
          },
          ...Object.fromEntries(
            (settings ?? []).map((row) => [row.id, row.value]),
          ),
        },
      } as Dataset;
    },
  });
}
export function useAdminActions() {
  const cache = useQueryClient();
  async function refresh() {
    await cache.invalidateQueries({
      predicate: ({ queryKey }) =>
        [
          "admin",
          "catalog",
          "settings",
          "lesson",
          "reward-config",
          "lab-catalog",
          "lab-exercise",
          "knowledge",
          "activity",
          "rewards",
        ].includes(String(queryKey[0])),
    });
  }
  return {
    refresh,
    async save(
      table: "paths" | "lessons" | "glossary",
      row: EditablePath | Lesson | Term,
    ) {
      await checked(
        backend()
          .from(table)
          .upsert(row as unknown as Record<string, unknown>)
          .select("id")
          .single(),
      );
      await refresh();
    },
    async remove(table: "paths" | "lessons" | "glossary", id: string) {
      await checked(
        backend().from(table).delete().eq("id", id).select("id").single(),
      );
      await refresh();
    },
    async settings<T extends keyof ConfigData>(id: T, value: ConfigData[T]) {
      await checked(
        backend()
          .from("app_settings")
          .upsert({ id, value })
          .select("id")
          .single(),
      );
      await refresh();
    },
    async order(
      collection: "paths" | "lessons",
      keys: string[],
      parent?: string,
    ) {
      await checked(
        backend().rpc("admin_reorder", {
          collection,
          keys,
          parent: parent ?? null,
        }),
      );
      await refresh();
    },
  };
}
export async function uploadMedia(file: File, privateAsset = false) {
  const bucket = privateAsset ? "pro-media" : "public-media";
  const clean = file.name
    .toLowerCase()
    .replace(/[^a-z0-9.-]/g, "-")
    .slice(-90);
  const key = crypto.randomUUID() + "/" + clean;
  await checked(
    backend().storage.from(bucket).upload(key, file, { upsert: false }),
  );
  return privateAsset
    ? bucket + "/" + key
    : backend().storage.from(bucket).getPublicUrl(key).data.publicUrl;
}
export async function listMedia() {
  const buckets = ["public-media", "pro-media"];
  const api = backend();
  const result = await Promise.all(
    buckets.map(async (bucket) => {
      const folders = await checked(
        api.storage.from(bucket).list("", { limit: 1000 }),
      );
      return (
        await Promise.all(
          (folders ?? []).map(async (folder) => {
            const files = folder.id
              ? [folder]
              : await checked(
                  api.storage.from(bucket).list(folder.name, { limit: 100 }),
                );
            return (files ?? []).map((file) => {
              const key = folder.id ? file.name : folder.name + "/" + file.name;
              return {
                name: file.name,
                bucket,
                key,
                reference:
                  bucket === "pro-media"
                    ? bucket + "/" + key
                    : api.storage.from(bucket).getPublicUrl(key).data.publicUrl,
              };
            });
          }),
        )
      ).flat();
    }),
  );
  return result.flat();
}
