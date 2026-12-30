// Production server for hosts that put the app to sleep (used by deploy/start.py).
//
// `next start` opens the port only once Next has loaded, and the page is useful only
// once the Python engine is up. On a small instance waking from sleep that takes most
// of a minute, spent looking at the host's loading screen. This opens the port first
// and, until both are ready, sends visitors to the same page on the always-on copy
// (LEM_INSTANT_URL). Without that variable they get a 503 and a Retry-After.
import http from "node:http";

const port = Number(process.env.PORT ?? 3000);
const engine = process.env.SIM_URL ?? "http://127.0.0.1:8000";
const instant = process.env.LEM_INSTANT_URL?.replace(/\/+$/, "");

let handle = null;

http
  .createServer((req, res) => {
    if (handle) return handle(req, res);
    const { pathname, search } = new URL(req.url ?? "/", "http://local");
    res.setHeader("cache-control", "no-store");
    if (instant && (req.method === "GET" || req.method === "HEAD") && !pathname.startsWith("/api/")) {
      res.writeHead(302, { location: `${instant}${pathname}${search}` }).end();
    } else {
      res.writeHead(503, { "content-type": "application/json", "retry-after": "5" });
      res.end(JSON.stringify({ detail: "The market is starting." }));
    }
  })
  .listen(port, "0.0.0.0", () => console.log(`serve  port ${port} open`));

const { default: next } = await import("next");
const app = next({ dev: false, hostname: "0.0.0.0", port });
await app.prepare();
while (!(await fetch(`${engine}/api/clock`).then((r) => r.ok, () => false))) {
  await new Promise((resolve) => setTimeout(resolve, 500));
}
handle = app.getRequestHandler();
console.log("serve  market ready");
