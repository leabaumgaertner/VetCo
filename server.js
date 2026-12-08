const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const {
  createDemoState,
  snapshot,
  startCheckIn,
  confirmPet,
  submitCheckIn,
  staffAction,
  offerAppointment,
  confirmAppointment
} = require("./src/domain");

const publicDir = path.join(__dirname, "public");

function json(res, status, payload) {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
  res.end(JSON.stringify(payload));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => { body += chunk; });
    req.on("end", () => {
      if (!body) return resolve({});
      try { resolve(JSON.parse(body)); } catch { reject(new Error("Request body must be valid JSON.")); }
    });
    req.on("error", reject);
  });
}

function publicFile(filePath, res) {
  const safePath = path.normalize(filePath).replace(/^([.][.][/\\])+/, "");
  const resolved = path.join(publicDir, safePath);
  if (!resolved.startsWith(publicDir)) return json(res, 403, { error: "Forbidden" });
  if (!fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) return json(res, 404, { error: "Not found" });
  const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml" };
  res.writeHead(200, { "content-type": types[path.extname(resolved)] || "application/octet-stream" });
  fs.createReadStream(resolved).pipe(res);
}

function createAppServer({ initialScenario = "routine", demoSession = { ownerId: "owner-alex", staffId: "staff-nora", staffRole: "Nurse" } } = {}) {
  let state = createDemoState({ scenario: initialScenario });
  // The fixed session is the demo stand-in for an authenticated identity provider.
  // Production wiring should resolve these values from the authenticated request.
  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, "http://localhost");
      if (req.method === "GET" && url.pathname === "/api/state") return json(res, 200, snapshot(state, { redactSensitive: true }));
      if (req.method === "POST" && url.pathname === "/api/demo/reset") {
        const body = await readBody(req);
        state = createDemoState({ scenario: body.scenario || "routine" });
        return json(res, 200, snapshot(state, { redactSensitive: true }));
      }
      if (req.method === "POST" && url.pathname === "/api/check-ins/start") {
        const body = await readBody(req);
        const checkIn = startCheckIn(state, { ...body, ownerId: demoSession.ownerId });
        return json(res, 200, { checkIn, state: snapshot(state, { redactSensitive: !checkIn.petId }) });
      }
      const confirmMatch = url.pathname.match(/^\/api\/check-ins\/([^/]+)\/confirm$/);
      if (req.method === "POST" && confirmMatch) {
        const body = await readBody(req);
        return json(res, 200, { checkIn: confirmPet(state, { ...body, ownerId: demoSession.ownerId, checkInId: confirmMatch[1] }), state: snapshot(state) });
      }
      const submitMatch = url.pathname.match(/^\/api\/check-ins\/([^/]+)\/submit$/);
      if (req.method === "POST" && submitMatch) {
        const body = await readBody(req);
        return json(res, 200, { checkIn: submitCheckIn(state, { ...body, ownerId: demoSession.ownerId, checkInId: submitMatch[1] }), state: snapshot(state) });
      }
      const staffMatch = url.pathname.match(/^\/api\/escalations\/([^/]+)\/actions$/);
      if (req.method === "POST" && staffMatch) {
        const body = await readBody(req);
        return json(res, 200, { action: staffAction(state, { ...body, actorId: demoSession.staffId, actorRole: demoSession.staffRole, escalationId: staffMatch[1] }), state: snapshot(state) });
      }
      if (req.method === "POST" && url.pathname === "/api/appointments/offer") {
        const body = await readBody(req);
        return json(res, 200, { appointment: offerAppointment(state, { ...body, actorId: demoSession.staffId, actorRole: demoSession.staffRole }), state: snapshot(state) });
      }
      const appointmentMatch = url.pathname.match(/^\/api\/appointments\/([^/]+)\/confirm$/);
      if (req.method === "POST" && appointmentMatch) {
        const body = await readBody(req);
        return json(res, 200, { appointment: confirmAppointment(state, { ...body, ownerId: demoSession.ownerId, handoffId: appointmentMatch[1] }), state: snapshot(state) });
      }
      if (req.method === "GET") return publicFile(url.pathname === "/" ? "index.html" : url.pathname.slice(1), res);
      return json(res, 404, { error: "Not found" });
    } catch (error) {
      const status = ["AUTHORIZATION_REQUIRED", "STAFF_ROLE_REQUIRED"].includes(error.code) ? 403 : 400;
      json(res, status, { error: error.message, code: error.code || "BAD_REQUEST" });
    }
  });
  return server;
}

if (require.main === module) {
  const port = Number(process.env.PORT || 3000);
  createAppServer().listen(port, "127.0.0.1", () => console.log(`VetCo demo running at http://localhost:${port}`));
}

module.exports = { createAppServer };
