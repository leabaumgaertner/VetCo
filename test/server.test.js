const test = require("node:test");
const assert = require("node:assert/strict");
const { EventEmitter } = require("node:events");
const { createAppServer } = require("../server");

function request(server, path, options = {}) {
  return new Promise((resolve, reject) => {
    const req = new EventEmitter();
    req.method = options.method || "GET";
    req.url = path;
    const response = new EventEmitter();
    let body = "";
    response.writeHead = (status) => { response.statusCode = status; };
    response.write = (chunk) => { body += chunk.toString(); };
    response.end = (chunk = "") => {
      body += chunk.toString();
      resolve({ status: response.statusCode, text: body, json: () => JSON.parse(body) });
    };
    server.emit("request", req, response);
    process.nextTick(() => {
      if (options.body) req.emit("data", Buffer.from(JSON.stringify(options.body)));
      req.emit("end");
    });
  });
}

test("local HTTP server serves UI and state API", async (t) => {
  const server = createAppServer();
  t.after(() => server.close());
  const stateResponse = await request(server, "/api/state");
  assert.equal(stateResponse.status, 200);
  const state = stateResponse.json();
  assert.equal(state.petCareRecord.sourceOfTruth, "structured Pet-care Record");
  assert.deepEqual(state.carePlans, []);
});

test("HTTP flow keeps identity gate before accepting a check-in", async (t) => {
  const server = createAppServer();
  t.after(() => server.close());
  const pendingResponse = await request(server, "/api/check-ins/start", { method: "POST", body: { actionId: "http-identity", ownerId: "owner-alex" } });
  const pending = pendingResponse.json();
  assert.equal(pending.checkIn.state, "identity-pending");
  assert.equal(pending.checkIn.sensitiveContent, null);
  const confirmResponse = await request(server, `/api/check-ins/${pending.checkIn.id}/confirm`, { method: "POST", body: { actionId: "http-identity-confirm", ownerId: "owner-alex", petId: "pet-luna", followUpId: "followup-postop-luna" } });
  assert.equal(confirmResponse.status, 200);
  const confirmed = confirmResponse.json();
  assert.equal(confirmed.checkIn.state, "in-progress");
  assert.equal(confirmed.checkIn.carePlanVersionId, "plan-postop-luna-v2");
});
