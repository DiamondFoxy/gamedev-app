import { randomBytes } from "node:crypto";
import { createServer, IncomingMessage } from "node:http";
import { Readable } from "node:stream";
import worker from "./worker.mjs";

const SESSION_SECRET = randomBytes(32).toString("hex");
const port = Number(process.env.RELAY_PORT || 8787);
if (!Number.isInteger(port) || port < 1 || port > 65535)
  throw Error("Invalid RELAY_PORT.");

createServer(async (incoming, outgoing) => {
  if (!(incoming instanceof IncomingMessage)) return;
  try {
    const headers = new Headers();
    for (const [key, value] of Object.entries(incoming.headers)) {
      if (typeof value === "string") headers.set(key, value);
    }
    const url = new URL("http://127.0.0.1:" + port + (incoming.url ?? "/"));
    const method = incoming.method ?? "GET";
    const request = new Request(url, {
      method,
      headers,
      ...(["GET", "HEAD"].includes(method)
        ? {}
        : { body: Readable.toWeb(incoming), duplex: "half" }),
    });
    const response = await worker.fetch(request, {
      RELAY_MODE: "mock",
      SESSION_SECRET,
    });
    outgoing.writeHead(response.status, Object.fromEntries(response.headers));
    if (response.body) Readable.fromWeb(response.body).pipe(outgoing);
    else outgoing.end();
  } catch {
    outgoing.writeHead(400);
    outgoing.end();
  }
}).listen(port, "127.0.0.1", () =>
  console.log("In-memory test relay listening at http://127.0.0.1:" + port),
);
