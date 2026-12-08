const MODEL_VERSION = "demo-gpt-vet-0.1";
const RULE_VERSION = "clinical-rules-2026.12";

const isoNow = () => new Date().toISOString();
const id = (prefix) => `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
const clone = (value) => JSON.parse(JSON.stringify(value));

function createDemoState({ scenario = "routine" } = {}) {
  const state = {
    demoScenario: scenario,
    customer: { id: "customer-001", name: "Alex Morgan", ownerId: "owner-alex" },
    owner: {
      id: "owner-alex",
      name: "Alex Morgan",
      role: "Owner",
      authorizedPetIds: ["pet-luna", "pet-milo"],
      consent: "granted",
      contactPreference: "sms"
    },
    staff: [
      { id: "staff-nora", name: "Nora Jensen", role: "Nurse", active: true },
      { id: "staff-oliver", name: "Oliver Berg", role: "Veterinarian", active: true }
    ],
    pets: [
      { id: "pet-luna", name: "Luna", species: "Dog", breed: "Cocker Spaniel", age: "6 years", initials: "LU" },
      { id: "pet-milo", name: "Milo", species: "Cat", breed: "Domestic Shorthair", age: "4 years", initials: "MI" }
    ],
    carePlans: [
      {
        id: "plan-postop-luna",
        petId: "pet-luna",
        context: "Post-operative recovery",
        status: "active",
        versions: [{
          id: "plan-postop-luna-v2",
          version: 2,
          status: "active",
          effectiveAt: "2026-12-06T09:00:00.000Z",
          author: "Dr. Oliver Berg",
          guidance: "Monitor incision, appetite, comfort, and mobility.",
          questions: ["How does the incision look today?", "Is Luna eating and drinking normally?", "How is her comfort and mobility?"]
        }, {
          id: "plan-postop-luna-v1",
          version: 1,
          status: "replaced",
          effectiveAt: "2026-12-01T09:00:00.000Z",
          replacedAt: "2026-12-06T09:00:00.000Z",
          author: "Dr. Oliver Berg",
          guidance: "Initial recovery monitoring.",
          questions: ["How is the incision healing?"]
        }]
      },
      {
        id: "plan-diabetes-luna",
        petId: "pet-luna",
        context: "Chronic condition · diabetes",
        status: "active",
        versions: [{
          id: "plan-diabetes-luna-v1",
          version: 1,
          status: "active",
          effectiveAt: "2026-11-20T09:00:00.000Z",
          author: "Dr. Oliver Berg",
          guidance: "Track appetite, water intake, energy, and the prescribed monitoring routine.",
          questions: ["How is Luna's appetite and energy?", "Any unusual thirst or urination?"]
        }]
      },
      {
        id: "plan-postop-milo",
        petId: "pet-milo",
        context: "Post-operative recovery",
        status: "active",
        versions: [{
          id: "plan-postop-milo-v1",
          version: 1,
          status: "active",
          effectiveAt: "2026-12-05T09:00:00.000Z",
          author: "Dr. Oliver Berg",
          guidance: "Monitor the procedure site and normal eating behavior.",
          questions: ["How does the procedure site look today?", "Is Milo eating normally?"]
        }]
      }
    ],
    followUps: [
      { id: "followup-postop-luna", petId: "pet-luna", carePlanId: "plan-postop-luna", carePlanVersionId: "plan-postop-luna-v2", context: "Post-operative recovery", originSchedule: "Daily at 18:00", state: "active", nextAction: "Owner check-in due today" },
      { id: "followup-diabetes-luna", petId: "pet-luna", carePlanId: "plan-diabetes-luna", carePlanVersionId: "plan-diabetes-luna-v1", context: "Chronic condition · diabetes", originSchedule: "Owner-initiated or daily at 08:00", state: "active", nextAction: "Owner check-in available" },
      { id: "followup-postop-milo", petId: "pet-milo", carePlanId: "plan-postop-milo", carePlanVersionId: "plan-postop-milo-v1", context: "Post-operative recovery", originSchedule: "Daily at 17:00", state: "active", nextAction: "Owner check-in due today" }
    ],
    checkIns: [],
    photos: [],
    warningEvents: [],
    escalations: [],
    staffActions: [],
    appointments: [],
    audits: [],
    actionIndex: {}
  };

  if (scenario === "conflict") {
    state.carePlans.push({
      id: "plan-postop-luna-conflict",
      petId: "pet-luna",
      context: "Conflicting post-operative guidance",
      status: "active",
      versions: [{
        id: "plan-postop-luna-conflict-v1",
        version: 1,
        status: "active",
        effectiveAt: "2026-12-08T09:00:00.000Z",
        author: "Dr. Nora Jensen",
        guidance: "Conflicting demo guidance requiring staff review.",
        questions: ["Confirm conflicting plan instructions for demo"]
      }]
    });
  }
  return state;
}

function audit(state, entry) {
  state.audits.push({
    id: id("audit"),
    at: isoNow(),
    actor: entry.actor || "VetCo orchestrator",
    actorRole: entry.actorRole || "System",
    action: entry.action,
    target: entry.target,
    previousState: entry.previousState || null,
    resultingState: entry.resultingState || null,
    carePlanVersionId: entry.carePlanVersionId || null,
    clinicalRuleVersion: entry.clinicalRuleVersion || null,
    modelVersion: entry.modelVersion || null,
    logicalActionId: entry.logicalActionId || null,
    outcome: entry.outcome || "recorded",
    reason: entry.reason || null
  });
}

function findPet(state, petId) { return state.pets.find((pet) => pet.id === petId); }
function findFollowUp(state, followUpId) { return state.followUps.find((followUp) => followUp.id === followUpId); }
function findPlanVersion(state, versionId) {
  for (const plan of state.carePlans) {
    const version = plan.versions.find((item) => item.id === versionId);
    if (version) return { plan, version };
  }
  return null;
}
function findCheckIn(state, checkInId) { return state.checkIns.find((checkIn) => checkIn.id === checkInId); }
function findEscalation(state, escalationId) { return state.escalations.find((escalation) => escalation.id === escalationId); }

function requireOwner(state, ownerId, petId) {
  if (ownerId !== state.owner.id || !state.owner.authorizedPetIds.includes(petId) || state.owner.consent !== "granted") {
    const error = new Error("Current owner authorization or consent does not allow this sensitive action.");
    error.code = "AUTHORIZATION_REQUIRED";
    throw error;
  }
}

function requireActionId(actionId) {
  if (typeof actionId !== "string" || !actionId.trim()) {
    const error = new Error("A non-empty logical action identity is required for safe retry.");
    error.code = "ACTION_ID_REQUIRED";
    throw error;
  }
}

function scopedActionId(scope, actionId) {
  requireActionId(actionId);
  return `${scope}:${actionId}`;
}

function requireStaff(state, actorId, actorRole) {
  const staff = state.staff.find((member) => member.id === actorId && member.role === actorRole && member.active);
  if (!staff) {
    const error = new Error("Current staff authorization does not match an active Nurse or Veterinarian.");
    error.code = "STAFF_ROLE_REQUIRED";
    throw error;
  }
  return staff;
}

function startCheckIn(state, { actionId, ownerId, petId = null, followUpId = null, origin = "scheduled" }) {
  const logicalActionId = scopedActionId("check-in.start", actionId);
  if (state.actionIndex[logicalActionId]) return clone(state.actionIndex[logicalActionId]);
  const candidates = state.followUps.filter((followUp) => state.owner.authorizedPetIds.includes(followUp.petId));
  if (!petId || !state.owner.authorizedPetIds.includes(petId)) {
    const checkIn = {
      id: id("checkin"), actionId, ownerId, petId: null, followUpId: null, carePlanVersionId: null,
      origin, state: "identity-pending", sensitiveContent: null,
      candidatePets: state.pets.filter((pet) => state.owner.authorizedPetIds.includes(pet.id)).map((pet) => ({ id: pet.id, name: pet.name, species: pet.species })),
      candidateFollowUps: candidates.map((followUp) => ({ id: followUp.id, petId: followUp.petId, context: followUp.context })),
      responses: [], photos: [], evaluation: null, createdAt: isoNow()
    };
    state.checkIns.push(checkIn);
    state.actionIndex[logicalActionId] = checkIn;
    audit(state, { action: "check-in.identity-pending", target: checkIn.id, logicalActionId, outcome: "blocked-until-pet-confirmed" });
    return clone(checkIn);
  }
  requireOwner(state, ownerId, petId);
  const followUp = followUpId ? findFollowUp(state, followUpId) : candidates.find((item) => item.petId === petId);
  if (!followUp || followUp.petId !== petId) throw new Error("A valid Follow-up for the confirmed Pet is required.");
  const version = findPlanVersion(state, followUp.carePlanVersionId);
  const checkIn = {
    id: id("checkin"), actionId, ownerId, petId, followUpId: followUp.id, carePlanVersionId: version.version.id,
    origin, state: "in-progress", sensitiveContent: { petName: findPet(state, petId).name, questions: version.version.questions },
    candidatePets: [], candidateFollowUps: [], responses: [], photos: [], evaluation: null, createdAt: isoNow()
  };
  state.checkIns.push(checkIn);
  state.actionIndex[logicalActionId] = checkIn;
  audit(state, { action: "check-in.started", target: checkIn.id, logicalActionId, carePlanVersionId: version.version.id, outcome: "in-progress" });
  return clone(checkIn);
}

function confirmPet(state, { actionId, checkInId, ownerId, petId, followUpId = null }) {
  const logicalActionId = scopedActionId("pet.confirm", actionId);
  if (state.actionIndex[logicalActionId]) return clone(state.actionIndex[logicalActionId]);
  const checkIn = findCheckIn(state, checkInId);
  if (!checkIn) throw new Error("Check-in not found.");
  if (checkIn.state !== "identity-pending") throw new Error("Pet identity can only be confirmed while a Check-in is identity-pending.");
  requireOwner(state, ownerId, petId);
  const followUp = followUpId ? findFollowUp(state, followUpId) : state.followUps.find((item) => item.petId === petId);
  if (!followUp || followUp.petId !== petId) throw new Error("Follow-up does not belong to the confirmed Pet.");
  const version = findPlanVersion(state, followUp.carePlanVersionId);
  checkIn.petId = petId;
  checkIn.followUpId = followUp.id;
  checkIn.carePlanVersionId = version.version.id;
  checkIn.state = "in-progress";
  checkIn.sensitiveContent = { petName: findPet(state, petId).name, questions: version.version.questions };
  checkIn.candidatePets = [];
  checkIn.candidateFollowUps = [];
  state.actionIndex[logicalActionId] = checkIn;
  audit(state, { action: "pet.identity-confirmed", target: checkIn.id, actor: ownerId, actorRole: "Owner", logicalActionId, carePlanVersionId: version.version.id, resultingState: checkIn.state, outcome: "sensitive-content-unlocked" });
  return clone(checkIn);
}

function normalizeResponses(responses = {}) {
  return Object.entries(responses).filter(([, value]) => String(value).trim()).map(([key, value]) => ({
    id: id("response"), key, value: String(value).trim(), receivedAt: isoNow(), provenance: "owner-provided"
  }));
}

function determineRule(state, checkIn, responseText) {
  if (state.demoScenario === "conflict") return { outcome: "conflict", severity: "conflict", ruleId: "rule-conflicting-active-plans-v1", route: "veterinary-conflict-queue", action: "hold-conflicting-actions" };
  if (/bleed|collapsed|collapse|difficulty breathing|can't breathe|seizure|unresponsive/i.test(responseText)) return { outcome: "urgent", severity: "urgent", ruleId: "rule-urgent-red-flag-v3", route: "urgent-on-call", fallback: "safe-fallback", action: "bypass-normal-follow-up" };
  if (/redness|red |swelling|not eating|vomit|lethargy|low appetite|missed insulin|unusual thirst/i.test(responseText)) return { outcome: "warning", severity: "warning-sign", ruleId: "rule-warning-observation-v4", route: "nurse-review", fallback: "staff-review-queue", action: "escalate-for-human-review" };
  return { outcome: "routine", severity: "routine", ruleId: "rule-routine-follow-up-v2", route: null, action: "continue-plan" };
}

function createEscalation(state, checkIn, rule, responseText, modelVersion) {
  const logicalActionId = `escalation:${checkIn.id}`;
  if (state.actionIndex[logicalActionId]) return state.actionIndex[logicalActionId];
  const urgentUnavailable = rule.outcome === "urgent" && state.demoScenario === "urgent-fallback";
  const escalation = {
    id: id("escalation"), logicalActionId, petId: checkIn.petId, followUpId: checkIn.followUpId, checkInId: checkIn.id,
    state: urgentUnavailable ? "uncertain" : (rule.outcome === "urgent" ? "dispatched" : "queued"), urgency: rule.severity,
    route: rule.route, fallback: rule.fallback || "staff-review-queue", concern: "Possible concern requiring veterinary staff review",
    triggeringResponses: checkIn.responses, responseSummary: responseText || "No text response; supporting context retained.",
    supportingContext: { photoIds: checkIn.photos.map((photo) => photo.id), conversationId: `conversation:${checkIn.id}` },
    carePlanVersionId: checkIn.carePlanVersionId, clinicalRuleVersion: `${rule.ruleId} · ${RULE_VERSION}`, modelVersion,
    delivery: urgentUnavailable ? "unknown" : "attempted", fallbackInvoked: urgentUnavailable, createdAt: isoNow(), staffOwner: null
  };
  state.escalations.push(escalation);
  state.actionIndex[logicalActionId] = escalation;
  const followUp = findFollowUp(state, checkIn.followUpId);
  const previous = followUp.state;
  followUp.state = rule.outcome === "conflict" ? "conflict" : "staff-controlled";
  followUp.nextAction = rule.outcome === "urgent" ? "Urgent staff review required; ordinary follow-up bypassed" : "Veterinary staff review required";
  state.warningEvents.push({ id: id("warning"), petId: checkIn.petId, followUpId: checkIn.followUpId, checkInId: checkIn.id, severity: rule.severity, ruleVersion: `${rule.ruleId} · ${RULE_VERSION}`, carePlanVersionId: checkIn.carePlanVersionId, modelVersion, escalationId: escalation.id, state: "open", createdAt: isoNow() });
  audit(state, { action: "escalation.created", target: escalation.id, logicalActionId, carePlanVersionId: checkIn.carePlanVersionId, clinicalRuleVersion: `${rule.ruleId} · ${RULE_VERSION}`, modelVersion, previousState: previous, resultingState: followUp.state, outcome: escalation.state, reason: rule.outcome === "urgent" ? "Urgent route attempted; no ordinary next step selected." : "Rule requires human review." });
  if (urgentUnavailable) audit(state, { action: "escalation.safe-fallback", target: escalation.id, logicalActionId, carePlanVersionId: checkIn.carePlanVersionId, clinicalRuleVersion: `${rule.ruleId} · ${RULE_VERSION}`, modelVersion, outcome: "uncertain", reason: "Urgent route unavailable; concern preserved and fallback invoked." });
  return escalation;
}

function submitCheckIn(state, { actionId, checkInId, ownerId, responses = {}, photo = null, aiFlag = false }) {
  const logicalActionId = scopedActionId("check-in.submit", actionId);
  if (state.actionIndex[logicalActionId]) return clone(state.actionIndex[logicalActionId]);
  const checkIn = findCheckIn(state, checkInId);
  if (!checkIn) throw new Error("Check-in not found.");
  requireOwner(state, ownerId, checkIn.petId);
  if (checkIn.state !== "in-progress") throw new Error("Check-in is not ready for submission.");
  if (responses.followUpId) {
    const selectedFollowUp = findFollowUp(state, responses.followUpId);
    if (!selectedFollowUp || selectedFollowUp.petId !== checkIn.petId) throw new Error("Follow-up does not belong to the confirmed Pet.");
    const selectedVersion = findPlanVersion(state, selectedFollowUp.carePlanVersionId);
    checkIn.followUpId = selectedFollowUp.id;
    checkIn.carePlanVersionId = selectedVersion.version.id;
  }
  checkIn.responses = normalizeResponses(Object.fromEntries(Object.entries(responses).filter(([key]) => key !== "followUpId")));
  if (photo) {
    const record = { id: id("photo"), petId: checkIn.petId, checkInId, name: photo.name || "owner-photo.jpg", mimeType: photo.mimeType || "image/jpeg", sizeKb: photo.sizeKb || 0, provenance: "owner-provided", consent: state.owner.consent, retention: "policy-controlled", processing: "supporting-context-only", receivedAt: isoNow() };
    state.photos.push(record);
    checkIn.photos.push(record);
  }
  const responseText = checkIn.responses.map((response) => response.value).join(" ");
  const modelVersion = aiFlag ? MODEL_VERSION : null;
  const possibleConcern = aiFlag ? "Possible pattern flagged for human review; no clinical action authorized by model output." : null;
  const rule = determineRule(state, checkIn, responseText);
  checkIn.state = rule.outcome === "routine" ? "evaluated" : "escalated";
  checkIn.evaluation = { outcome: rule.outcome, severity: rule.severity, clinicalRuleVersion: `${rule.ruleId} · ${RULE_VERSION}`, modelVersion, possibleConcern, allowedAction: rule.action, nextAction: rule.outcome === "routine" ? "Continue the active Care Plan" : rule.action };
  if (rule.outcome === "routine") {
    checkIn.actionResult = "Plan-allowed follow-up continues.";
    audit(state, { action: "check-in.evaluated", target: checkIn.id, logicalActionId, carePlanVersionId: checkIn.carePlanVersionId, clinicalRuleVersion: `${rule.ruleId} · ${RULE_VERSION}`, modelVersion, resultingState: checkIn.state, outcome: "routine" });
  } else {
    checkIn.actionResult = rule.outcome === "urgent" ? "Normal follow-up bypassed; urgent route attempted." : "Normal clinical action held for veterinary staff.";
    const escalation = createEscalation(state, checkIn, rule, responseText, modelVersion);
    checkIn.escalationId = escalation.id;
  }
  state.actionIndex[logicalActionId] = checkIn;
  return clone(checkIn);
}

function staffAction(state, { actionId, escalationId, actorId, actorRole, type, reason = "" }) {
  const logicalActionId = scopedActionId("staff.action", actionId);
  if (state.actionIndex[logicalActionId]) return clone(state.actionIndex[logicalActionId]);
  requireStaff(state, actorId, actorRole);
  const escalation = findEscalation(state, escalationId);
  if (!escalation) throw new Error("Escalation not found.");
  if (["resolved", "further-escalated"].includes(escalation.state)) throw new Error("This Escalation is terminal and cannot accept another staff action.");
  const followUp = findFollowUp(state, escalation.followUpId);
  const previous = escalation.state;
  const allowedTransitions = {
    queued: ["take-control", "pause", "resolve", "further-escalate"],
    dispatched: ["take-control", "pause", "resolve", "further-escalate"],
    uncertain: ["take-control", "pause", "resolve", "further-escalate"],
    "staff-controlled": ["pause", "resolve", "further-escalate"],
    paused: ["take-control", "resolve", "further-escalate"]
  };
  if (!allowedTransitions[escalation.state]?.includes(type)) throw new Error(`Staff action ${type} is not allowed from Escalation state ${escalation.state}.`);
  const resulting = { "take-control": "staff-controlled", pause: "paused", resolve: "resolved", "further-escalate": "further-escalated" }[type];
  if (!resulting) throw new Error("Unsupported staff action.");
  if (["pause", "resolve", "further-escalate"].includes(type) && !reason.trim()) throw new Error("A reason is required for this staff action.");
  escalation.state = resulting;
  escalation.staffOwner = actorId;
  if (type === "further-escalate") escalation.route = "veterinarian-review";
  const action = { id: id("staff-action"), logicalActionId, escalationId, followUpId: followUp.id, actorId, actorRole, type, reason: reason || null, authorization: "current-role-verified", at: isoNow(), resultingState: resulting, carePlanVersionId: escalation.carePlanVersionId, clinicalRuleVersion: escalation.clinicalRuleVersion, modelVersion: escalation.modelVersion };
  state.staffActions.push(action);
  followUp.state = type === "resolve" ? "resolved" : resulting;
  followUp.nextAction = type === "resolve" ? "Clinical closure recorded by staff" : `Staff action: ${type}`;
  state.actionIndex[logicalActionId] = action;
  audit(state, { action: `staff.${type}`, target: escalation.id, actor: actorId, actorRole, logicalActionId, carePlanVersionId: escalation.carePlanVersionId, clinicalRuleVersion: escalation.clinicalRuleVersion, modelVersion: escalation.modelVersion, previousState: previous, resultingState: resulting, reason, outcome: "authorized-and-recorded" });
  return clone(action);
}

function offerAppointment(state, { actionId, petId, followUpId, purpose = "Follow-up appointment", actorId = "staff-nora", actorRole = "Nurse" }) {
  const logicalActionId = scopedActionId("appointment.offer", actionId);
  if (state.actionIndex[logicalActionId]) return clone(state.actionIndex[logicalActionId]);
  requireStaff(state, actorId, actorRole);
  const followUp = findFollowUp(state, followUpId);
  if (!findPet(state, petId) || !followUp || followUp.petId !== petId) throw new Error("Appointment handoff must reference a matching Pet and Follow-up.");
  const handoff = { id: id("handoff"), logicalActionId, petId, followUpId, purpose, offeredBy: actorId, offeredByRole: actorRole, carePlanVersionId: followUp.carePlanVersionId, state: "offered", confirmation: null, schedulingOutcome: null, offeredAt: isoNow(), message: "This is a scheduling request, not a confirmed appointment." };
  state.appointments.push(handoff);
  state.actionIndex[logicalActionId] = handoff;
  audit(state, { action: "appointment-handoff.offered", target: handoff.id, actor: actorId, actorRole, logicalActionId, carePlanVersionId: followUp.carePlanVersionId, resultingState: handoff.state, outcome: "confirmation-required" });
  return clone(handoff);
}

function confirmAppointment(state, { actionId, handoffId, ownerId, decision }) {
  const logicalActionId = scopedActionId("appointment.confirm", actionId);
  if (state.actionIndex[logicalActionId]) return clone(state.actionIndex[logicalActionId]);
  const handoff = state.appointments.find((item) => item.id === handoffId);
  if (!handoff) throw new Error("Appointment handoff not found.");
  if (handoff.state !== "offered") throw new Error("This Appointment Handoff is no longer awaiting Owner confirmation.");
  requireOwner(state, ownerId, handoff.petId);
  if (decision === "reject") {
    handoff.state = "rejected";
    handoff.confirmation = { actorId: ownerId, at: isoNow(), decision };
    audit(state, { action: "appointment-handoff.rejected", target: handoff.id, actor: ownerId, actorRole: "Owner", logicalActionId, carePlanVersionId: handoff.carePlanVersionId, resultingState: handoff.state, outcome: "not-submitted" });
  } else if (decision === "confirm") {
    handoff.state = "uncertain";
    handoff.confirmation = { actorId: ownerId, at: isoNow(), decision };
    handoff.schedulingOutcome = "pending/unknown";
    audit(state, { action: "appointment-handoff.confirmed", target: handoff.id, actor: ownerId, actorRole: "Owner", logicalActionId, carePlanVersionId: handoff.carePlanVersionId, resultingState: handoff.state, outcome: handoff.state, reason: "External scheduling outcome is unknown; no booking claimed." });
  } else throw new Error("Appointment decision must be confirm or reject.");
  state.actionIndex[logicalActionId] = handoff;
  return clone(handoff);
}

function snapshot(state, { redactSensitive = false } = {}) {
  if (redactSensitive) {
    return clone({
      demoScenario: state.demoScenario,
      customer: { id: state.customer.id, name: state.customer.name },
      owner: { id: state.owner.id, name: state.owner.name, role: state.owner.role },
      staff: [],
      pets: state.pets.map((item) => ({ id: item.id, name: item.name, species: item.species })),
      carePlans: [],
      followUps: [],
      checkIns: [],
      photos: [],
      warningEvents: [],
      escalations: [],
      staffActions: [],
      appointments: [],
      audits: [],
      petCareRecord: {
        id: "record-redacted",
        sourceOfTruth: "structured Pet-care Record",
        structuredCounts: { checkIns: 0, warningEvents: 0, escalations: 0, staffActions: 0 },
        supportingContext: { photos: 0, conversations: 0 },
        policy: { consent: "not disclosed", contactPreference: "not disclosed", retention: "policy-controlled", deletion: "audit-preserving" }
      }
    });
  }
  return clone({
    demoScenario: state.demoScenario,
    customer: state.customer,
    owner: state.owner,
    staff: state.staff,
    pets: state.pets,
    carePlans: state.carePlans,
    followUps: state.followUps,
    checkIns: state.checkIns,
    photos: state.photos,
    warningEvents: state.warningEvents,
    escalations: state.escalations,
    staffActions: state.staffActions,
    appointments: state.appointments,
    audits: state.audits,
    petCareRecord: {
      id: "record-pet-luna",
      sourceOfTruth: "structured Pet-care Record",
      structuredCounts: { checkIns: state.checkIns.length, warningEvents: state.warningEvents.length, escalations: state.escalations.length, staffActions: state.staffActions.length },
      supportingContext: { photos: state.photos.length, conversations: state.checkIns.length },
      policy: { consent: state.owner.consent, contactPreference: state.owner.contactPreference, retention: "policy-controlled", deletion: "audit-preserving" }
    }
  });
}

module.exports = {
  MODEL_VERSION,
  RULE_VERSION,
  createDemoState,
  snapshot,
  startCheckIn,
  confirmPet,
  submitCheckIn,
  staffAction,
  offerAppointment,
  confirmAppointment
};
