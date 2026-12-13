import { invoke, isTauri } from "@tauri-apps/api/core";
import { useQuery } from "@tanstack/react-query";
import { browserState } from "../../lib/indexed-state";
import type { Article } from "./articles";

export type SupportConfig = {
  email?: string;
  website?: string;
  community?: string;
  articles?: Article[];
};
export type TicketPayload = {
  name: string;
  email: string;
  topic: string;
  message: string;
  screenshot?: string;
  diagnostics?: string;
};
export type Ticket = {
  id: string;
  at: number;
  status: string;
  payload: TicketPayload;
  answer: string;
};
export type DeviceInfo = {
  version: string;
  os: string;
  device: string;
  logs: string[];
};

export function nativeSupport<T>(action: string, data: unknown = {}) {
  return invoke<T>("local_support", { action, data }).catch(
    (error: unknown) => {
      throw new Error(
        typeof error === "string"
          ? error
          : "Could not complete this support request.",
      );
    },
  );
}
const cacheKey = "help-tickets";
async function webTickets(): Promise<Ticket[]> {
  return JSON.parse((await browserState(cacheKey)) ?? "[]") as Ticket[];
}
export async function listTickets(admin = false): Promise<Ticket[]> {
  return isTauri()
    ? nativeSupport<Ticket[]>(admin ? "all" : "mine")
    : webTickets();
}
export async function createTicket(payload: TicketPayload): Promise<Ticket> {
  if (isTauri()) return nativeSupport("create", payload);
  const ticket: Ticket = {
    id: "GDQ-" + crypto.randomUUID().replaceAll("-", "").toUpperCase(),
    at: Math.floor(Date.now() / 1000),
    status: "Saved locally",
    payload,
    answer: "",
  };
  await browserState(
    cacheKey,
    JSON.stringify([ticket, ...(await webTickets())].slice(0, 100)),
  );
  return ticket;
}
export async function handoff(id: string) {
  if (isTauri()) {
    await nativeSupport("handoff", { id });
    return;
  }
  const existing = await webTickets();
  await browserState(
    cacheKey,
    JSON.stringify(
      existing.map((row) =>
        row.id === id && row.status !== "Resolved"
          ? { ...row, status: "Opened support channel" }
          : row,
      ),
    ),
  );
}
export function useSupportConfig() {
  return useQuery({
    queryKey: ["support-config"],
    networkMode: "always",
    queryFn: () =>
      isTauri()
        ? nativeSupport<SupportConfig>("config")
        : Promise.resolve({} as SupportConfig),
  });
}
export function safeWebsite(value?: string) {
  if (!value) return "";
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password
      ? url.toString()
      : "";
  } catch {
    return "";
  }
}
export const validEmail = (value: string) =>
  /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(value);
export function compose(ticket: Ticket) {
  const { name, email, topic, message, diagnostics, screenshot } =
    ticket.payload;
  return [
    "Ticket " + ticket.id,
    "Name: " + name,
    "Email: " + email,
    "Topic: " + topic,
    "",
    message,
    diagnostics ? "\n" + diagnostics : "",
    screenshot
      ? "\nScreenshot saved with the ticket. Add it to the message manually."
      : "",
  ]
    .filter((line, index) => line || index === 4)
    .join("\n");
}
export async function diagnosticText(version: string) {
  let info: DeviceInfo = { version, os: "Browser", device: "Web", logs: [] };
  if (isTauri()) info = await nativeSupport("bugInfo");
  const android = navigator.userAgent.match(/Android\s+[0-9.]+/i)?.[0];
  return [
    "App version: " + info.version,
    "OS: " + (android ?? info.os),
    "Device type: " + info.device,
    "Recent app events (latest first):",
    ...info.logs,
  ].join("\n");
}
