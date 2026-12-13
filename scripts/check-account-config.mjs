import { loadEnv } from "vite";
import { validatePublicConfig } from "../src/services/public-config.ts";

const env = loadEnv("production", process.cwd(), "VITE_");
const result = validatePublicConfig(
  env.VITE_SUPABASE_URL,
  env.VITE_SUPABASE_ANON_KEY,
);
if (!result.ok) {
  console.error("Account configuration: " + result.problems.join("; "));
  console.error(
    "Fill .env from .env.example, or set the two public values in CI.",
  );
  process.exitCode = 1;
} else if (
  ["localhost", "127.0.0.1", "[::1]"].includes(new URL(result.url).hostname)
) {
  console.error(
    "Release builds require a Supabase URL reachable from each device. Loopback URLs are only for local development.",
  );
  process.exitCode = 1;
}
