const test = require("node:test");
const assert = require("node:assert/strict");
const {
  createDemoState,
  snapshot,
  startCheckIn,
  confirmPet,
  submitCheckIn,
  staffAction,
  offerAppointment,
  confirmAppointment
} = require("../src/domain");

function ownerCheckIn(state, actionId = "checkin-action") {
  const pending = startCheckIn(state, { actionId, ownerId: "owner-alex" });
  return confirmPet(state, { actionId: `${actionId}-confirm`, checkInId: pending.id, ownerId: "owner-alex", petId: "pet-luna", followUpId: "followup-postop-luna" });
}

test("sensitive check-ins stay identity-pending until the owner confirms a pet", () => {
  const state = createDemoState();
  const pending = startCheckIn(state, { actionId: "identity-1", ownerId: "owner-alex" });
  assert.equal(pending.state, "identity-pending");
  assert.equal(pending.sensitiveContent, null);
  assert.equal(pending.candidatePets.length, 2);
  const confirmed = confirmPet(state, { actionId: "identity-1-confirm", checkInId: pending.id, ownerId: "owner-alex", petId: "pet-luna", followUpId: "followup-postop-luna" });
  assert.equal(confirmed.state, "in-progress");
  assert.equal(confirmed.petId, "pet-luna");
  assert.ok(confirmed.sensitiveContent.questions.length);
});

test("authorization failure does not unlock a sensitive interaction", () => {
  const state = createDemoState();
  const pending = startCheckIn(state, { actionId: "identity-2", ownerId: "unknown-owner" });
  assert.throws(() => confirmPet(state, { actionId: "identity-2-confirm", checkInId: pending.id, ownerId: "unknown-owner", petId: "pet-luna" }), { code: "AUTHORIZATION_REQUIRED" });
});

test("state-changing actions require logical action identities", () => {
  const state = createDemoState();
  assert.throws(() => startCheckIn(state, { ownerId: "owner-alex" }), { code: "ACTION_ID_REQUIRED" });
});

test("routine check-in records structured outcome, plan version, photo context, and AI metadata", () => {
  const state = createDemoState();
  const checkIn = ownerCheckIn(state, "routine-1");
  const result = submitCheckIn(state, { actionId: "routine-submit-1", checkInId: checkIn.id, ownerId: "owner-alex", responses: { observation: "Luna is comfortable and eating normally." }, photo: { name: "incision.jpg", mimeType: "image/jpeg", sizeKb: 120 }, aiFlag: true });
  assert.equal(result.evaluation.outcome, "routine");
  assert.equal(result.carePlanVersionId, "plan-postop-luna-v2");
  assert.equal(result.photos.length, 1);
  assert.equal(result.evaluation.modelVersion, "demo-gpt-vet-0.1");
  assert.equal(state.escalations.length, 0);
  assert.equal(state.petCareRecord, undefined);
  assert.equal(snapshot(state).petCareRecord.structuredCounts.checkIns, 1);
});

test("warning rule creates one staff escalation with supporting context", () => {
  const state = createDemoState({ scenario: "warning" });
  const checkIn = ownerCheckIn(state, "warning-1");
  const result = submitCheckIn(state, { actionId: "warning-submit-1", checkInId: checkIn.id, ownerId: "owner-alex", responses: { observation: "There is redness and mild swelling." }, photo: { name: "redness.jpg", mimeType: "image/jpeg", sizeKb: 90 } });
  assert.equal(result.evaluation.outcome, "warning");
  assert.equal(result.state, "escalated");
  assert.equal(state.escalations.length, 1);
  assert.equal(state.escalations[0].state, "queued");
  assert.deepEqual(state.escalations[0].supportingContext.photoIds, [state.photos[0].id]);
  assert.match(state.escalations[0].clinicalRuleVersion, /clinical-rules-2026.12/);
  assert.equal(state.followUps.find((item) => item.id === checkIn.followUpId).state, "staff-controlled");
});

test("urgent concern bypasses ordinary follow-up and invokes safe fallback when route is unavailable", () => {
  const state = createDemoState({ scenario: "urgent-fallback" });
  const checkIn = ownerCheckIn(state, "urgent-1");
  const result = submitCheckIn(state, { actionId: "urgent-submit-1", checkInId: checkIn.id, ownerId: "owner-alex", responses: { observation: "Luna is bleeding and collapsed." } });
  assert.equal(result.evaluation.outcome, "urgent");
  assert.equal(result.actionResult, "Normal follow-up bypassed; urgent route attempted.");
  assert.equal(state.escalations[0].state, "uncertain");
  assert.equal(state.escalations[0].fallbackInvoked, true);
  assert.equal(state.followUps.find((item) => item.id === checkIn.followUpId).nextAction, "Urgent staff review required; ordinary follow-up bypassed");
  assert.ok(state.audits.some((entry) => entry.action === "escalation.safe-fallback" && entry.outcome === "uncertain"));
});

test("active plan conflict is routed to staff without choosing a plan", () => {
  const state = createDemoState({ scenario: "conflict" });
  const checkIn = ownerCheckIn(state, "conflict-1");
  const result = submitCheckIn(state, { actionId: "conflict-submit-1", checkInId: checkIn.id, ownerId: "owner-alex", responses: { observation: "I need help with the conflicting instructions." } });
  assert.equal(result.evaluation.outcome, "conflict");
  assert.equal(state.escalations[0].route, "veterinary-conflict-queue");
  assert.equal(state.followUps.find((item) => item.id === checkIn.followUpId).state, "conflict");
  assert.equal(result.evaluation.allowedAction, "hold-conflicting-actions");
});

test("AI possible concern cannot override clinician-authored routine rule", () => {
  const state = createDemoState();
  const checkIn = ownerCheckIn(state, "ai-1");
  const result = submitCheckIn(state, { actionId: "ai-submit-1", checkInId: checkIn.id, ownerId: "owner-alex", responses: { observation: "Everything looks normal." }, aiFlag: true });
  assert.equal(result.evaluation.outcome, "routine");
  assert.match(result.evaluation.possibleConcern, /possible pattern/i);
  assert.equal(state.escalations.length, 0);
});

test("same logical check-in action is idempotent", () => {
  const state = createDemoState();
  const checkIn = ownerCheckIn(state, "retry-1");
  const first = submitCheckIn(state, { actionId: "retry-submit", checkInId: checkIn.id, ownerId: "owner-alex", responses: { observation: "redness" } });
  const second = submitCheckIn(state, { actionId: "retry-submit", checkInId: checkIn.id, ownerId: "owner-alex", responses: { observation: "bleeding" } });
  assert.equal(first.id, second.id);
  assert.equal(state.checkIns.length, 1);
  assert.equal(state.escalations.length, 1);
});

test("staff actions require a clinical role and remain auditable", () => {
  const state = createDemoState({ scenario: "warning" });
  const checkIn = ownerCheckIn(state, "staff-1");
  submitCheckIn(state, { actionId: "staff-submit", checkInId: checkIn.id, ownerId: "owner-alex", responses: { observation: "not eating" } });
  const escalation = state.escalations[0];
  assert.throws(() => staffAction(state, { actionId: "bad-staff-action", escalationId: escalation.id, actorId: "owner-alex", actorRole: "Owner", type: "resolve", reason: "I decided it is fine" }), { code: "STAFF_ROLE_REQUIRED" });
  const action = staffAction(state, { actionId: "good-staff-action", escalationId: escalation.id, actorId: "staff-nora", actorRole: "Nurse", type: "resolve", reason: "Reviewed owner response and supporting context." });
  assert.equal(action.resultingState, "resolved");
  assert.equal(state.followUps.find((item) => item.id === checkIn.followUpId).state, "resolved");
  assert.ok(state.audits.some((entry) => entry.action === "staff.resolve" && entry.actor === "staff-nora"));
  assert.throws(() => staffAction(state, { actionId: "after-resolve", escalationId: escalation.id, actorId: "staff-nora", actorRole: "Nurse", type: "pause", reason: "Trying to reopen a terminal escalation" }), /terminal/);
});

test("staff authorization cannot be spoofed by pairing an owner id with a staff role", () => {
  const state = createDemoState({ scenario: "warning" });
  const checkIn = ownerCheckIn(state, "spoof-1");
  submitCheckIn(state, { actionId: "spoof-submit", checkInId: checkIn.id, ownerId: "owner-alex", responses: { observation: "redness" } });
  assert.throws(() => staffAction(state, { actionId: "spoof-action", escalationId: state.escalations[0].id, actorId: "owner-alex", actorRole: "Nurse", type: "take-control" }), { code: "STAFF_ROLE_REQUIRED" });
});

test("confirmed Pet identity cannot be reassigned after the Check-in starts", () => {
  const state = createDemoState();
  const checkIn = ownerCheckIn(state, "immutable-1");
  assert.throws(() => confirmPet(state, { actionId: "immutable-reassign", checkInId: checkIn.id, ownerId: "owner-alex", petId: "pet-milo", followUpId: "followup-postop-milo" }), /identity-pending/);
});

test("appointment offers require an authorized staff actor and matching Follow-up", () => {
  const state = createDemoState();
  assert.throws(() => offerAppointment(state, { actionId: "bad-offer-1", actorId: "owner-alex", actorRole: "Nurse", petId: "pet-luna", followUpId: "followup-postop-luna" }), { code: "STAFF_ROLE_REQUIRED" });
  assert.throws(() => offerAppointment(state, { actionId: "bad-offer-2", actorId: "staff-nora", actorRole: "Nurse", petId: "pet-luna", followUpId: "followup-postop-milo" }), /matching Pet/);
});

test("text-only submissions do not claim AI contribution", () => {
  const state = createDemoState();
  const checkIn = ownerCheckIn(state, "no-ai-1");
  const result = submitCheckIn(state, { actionId: "no-ai-submit", checkInId: checkIn.id, ownerId: "owner-alex", responses: { observation: "routine" } });
  assert.equal(result.evaluation.modelVersion, null);
});

test("appointment handoff needs explicit owner confirmation and preserves uncertainty", () => {
  const state = createDemoState({ scenario: "scheduling-uncertain" });
  const offered = offerAppointment(state, { actionId: "offer-1", actorId: "staff-nora", actorRole: "Nurse", petId: "pet-luna", followUpId: "followup-postop-luna", purpose: "Review concern" });
  assert.equal(offered.state, "offered");
  assert.equal(offered.schedulingOutcome, null);
  const confirmed = confirmAppointment(state, { actionId: "confirm-1", handoffId: offered.id, ownerId: "owner-alex", decision: "confirm" });
  assert.equal(confirmed.state, "uncertain");
  assert.equal(confirmed.schedulingOutcome, "pending/unknown");
  assert.match(confirmed.message, /not a confirmed appointment/);
  const retry = confirmAppointment(state, { actionId: "confirm-1", handoffId: offered.id, ownerId: "owner-alex", decision: "confirm" });
  assert.equal(retry.id, confirmed.id);
  assert.equal(state.appointments.length, 1);
});

test("appointment rejection does not submit a scheduling request", () => {
  const state = createDemoState();
  const offered = offerAppointment(state, { actionId: "offer-2", actorId: "staff-nora", actorRole: "Nurse", petId: "pet-luna", followUpId: "followup-postop-luna" });
  const rejected = confirmAppointment(state, { actionId: "reject-2", handoffId: offered.id, ownerId: "owner-alex", decision: "reject" });
  assert.equal(rejected.state, "rejected");
  assert.equal(rejected.schedulingOutcome, null);
});
