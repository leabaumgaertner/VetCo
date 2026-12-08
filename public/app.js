let state;
let currentCheckIn;
let activeView = "owner";
let activeScenario = "routine";

const $ = (selector) => document.querySelector(selector);
const esc = (value) => String(value ?? "").replace(/[&<>\"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#039;" }[char]));
const pet = (id) => state.pets.find((item) => item.id === id);
const followUp = (id) => state.followUps.find((item) => item.id === id);
const stateClass = (value) => ({ routine: "state-green", evaluated: "state-green", active: "state-green", warning: "state-amber", "warning-sign": "state-amber", urgent: "state-red", uncertain: "state-red", conflict: "state-purple", "staff-controlled": "state-blue", resolved: "state-green", paused: "state-amber", accepted: "state-green", queued: "state-amber", dispatched: "state-red", offered: "state-blue", "in-progress": "state-blue", "identity-pending": "state-amber" }[value] || "state-gray");
const pretty = (value) => String(value || "").replaceAll("-", " ");

async function api(path, options = {}) {
  const response = await fetch(path, { ...options, headers: { "content-type": "application/json", ...(options.headers || {}) } });
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || "Request failed");
  return body;
}

async function load() {
  state = await (await fetch("/api/state")).json();
  render();
  if (!currentCheckIn) await beginIdentityGate();
}

async function beginIdentityGate() {
  const result = await api("/api/check-ins/start", { method: "POST", body: JSON.stringify({ actionId: `ui-start-${Date.now()}`, ownerId: "owner-alex", origin: "scheduled" }) });
  state = result.state;
  currentCheckIn = result.checkIn;
  render();
}

async function resetScenario(scenario) {
  activeScenario = scenario;
  activeView = "owner";
  currentCheckIn = null;
  const result = await api("/api/demo/reset", { method: "POST", body: JSON.stringify({ scenario }) });
  state = result;
  render();
  await beginIdentityGate();
}

function render() {
  document.querySelectorAll(".scenario").forEach((button) => button.classList.toggle("active", button.dataset.scenario === activeScenario));
  document.querySelectorAll(".tab").forEach((button) => button.classList.toggle("active", button.dataset.view === activeView));
  document.querySelectorAll(".view").forEach((view) => view.classList.toggle("hidden", view.id !== `view-${activeView}`));
  $("#escalation-count").textContent = String(state.escalations.length).padStart(2, "0");
  renderOwner();
  renderStaff();
  renderRecord();
}

function renderOwner() {
  const openCheckIn = currentCheckIn && state.checkIns.find((item) => item.id === currentCheckIn.id);
  const content = openCheckIn?.state === "in-progress" ? renderCheckInForm(openCheckIn) : openCheckIn?.evaluation ? renderCheckInResult(openCheckIn) : renderIdentity(openCheckIn);
  $("#view-owner").innerHTML = `<div class="grid"><div>${content}</div><div>${renderOwnerSide()}</div></div>`;
  $("#confirm-pet-form")?.addEventListener("submit", confirmSelectedPet);
  $("#checkin-form")?.addEventListener("submit", submitCurrentCheckIn);
  $("#new-checkin")?.addEventListener("click", async () => { currentCheckIn = null; await beginIdentityGate(); });
  $("#offer-appointment")?.addEventListener("click", offerAppointment);
  $("#confirm-appointment")?.addEventListener("click", confirmAppointment);
  $("#reject-appointment")?.addEventListener("click", rejectAppointment);
}

function renderCheckInResult(checkIn) {
  const outcome = checkIn.evaluation.outcome;
  const heading = { routine: "Routine follow-up recorded", warning: "Possible warning routed to staff", urgent: "Urgent concern routed through fallback", conflict: "Conflicting plans held for staff" }[outcome] || "Check-in recorded";
  const detail = { routine: "The active Care Plan allows follow-up to continue. No clinical conclusion was made by the agent.", warning: "A clinician-authored rule matched the observation. Veterinary staff now own the next action.", urgent: "Normal follow-up was bypassed. The urgent route outcome remains visible and is not marked reviewed.", conflict: "The active plans were not silently prioritized. Conflicting guidance is visible to veterinary staff." }[outcome] || "The structured outcome is preserved in the Pet-care Record.";
  return `<article class="card card-pad"><div class="card-title"><div><span class="mini-label">Step 03 · structured outcome</span><h2>${esc(heading)}</h2><p>${esc(pet(checkIn.petId)?.name || "Pet")} · ${esc(checkIn.origin)} Check-in · plan ${esc(checkIn.carePlanVersionId)}</p></div><span class="state ${stateClass(outcome)}">${esc(pretty(outcome))}</span></div><div class="outcome ${esc(outcome)}"><h3>${esc(checkIn.actionResult)}</h3><p>${esc(detail)}</p></div>${checkIn.evaluation.possibleConcern ? `<div class="notice" style="margin-top:12px"><strong>Mock AI interpretation</strong><br />${esc(checkIn.evaluation.possibleConcern)}</div>` : ""}<div class="meta-chips"><span class="chip">rule ${esc(checkIn.evaluation.clinicalRuleVersion)}</span><span class="chip">model ${esc(checkIn.evaluation.modelVersion || "not used")}</span><span class="chip">${checkIn.photos.length} Photo Evidence link(s)</span></div><button class="btn btn-secondary" id="new-checkin" style="margin-top:18px">Start another check-in</button></article>`;
}

function renderIdentity(checkIn) {
  const candidates = checkIn?.candidatePets || state.pets;
  return `<article class="card card-pad"><div class="card-title"><div><span class="mini-label">Step 01 · identity gate</span><h2>Which pet are we checking in about?</h2><p>Alex has access to more than one pet. VetCo pauses before showing care-plan content.</p></div><span class="state ${stateClass(checkIn?.state || "identity-pending")}">${pretty(checkIn?.state || "identity-pending")}</span></div><div class="identity-banner"><strong>Privacy boundary</strong>Pet-specific questions and records stay hidden until the Owner explicitly confirms the intended Pet.</div><form id="confirm-pet-form"><div class="pet-list">${candidates.map((item) => `<label class="pet-choice"><input type="radio" name="petId" value="${item.id}" required /><span class="pet-avatar">${esc(item.initials || item.name.slice(0, 2).toUpperCase())}</span><span><strong>${esc(item.name)}</strong><small>${esc(item.species)} · ${esc(item.breed || "Pet")}</small></span></label>`).join("")}</div><button class="btn btn-primary" type="submit" style="margin-top:16px">Confirm pet and continue →</button></form></article>`;
}

function renderCheckInForm(checkIn) {
  const followUps = state.followUps.filter((item) => item.petId === checkIn.petId);
  const selected = followUps.find((item) => item.id === checkIn.followUpId) || followUps[0];
  return `<article class="card card-pad"><div class="card-title"><div><span class="mini-label">Step 02 · owner check-in</span><h2>${esc(pet(checkIn.petId).name)}'s update</h2><p>Identity confirmed. Choose the applicable Follow-up; scheduled and owner-initiated interactions remain separate.</p></div><span class="state state-blue">in progress</span></div><form id="checkin-form" class="form-grid"><div class="field"><label for="follow-up">Applicable Follow-up</label><select id="follow-up" name="followUpId">${followUps.map((item) => `<option value="${item.id}" ${item.id === selected.id ? "selected" : ""}>${esc(item.context)} · ${esc(item.originSchedule)}</option>`).join("")}</select></div><div class="field"><label for="observation">Owner observation</label><textarea id="observation" name="observation" placeholder="Describe what you can observe. For the demo, try: routine, redness, not eating, or bleeding."></textarea></div><label class="check-row"><input type="checkbox" name="photo" /> Attach Photo Evidence <span class="chip">optional · retained as supporting context</span></label><label class="check-row"><input type="checkbox" name="aiFlag" /> Add mock AI language interpretation <span class="chip">${esc("model " + "demo-gpt-vet-0.1")}</span></label><button class="btn btn-primary" type="submit">Submit check-in →</button></form></article>`;
}

function renderOwnerSide() {
  const plans = state.carePlans.filter((item) => item.petId === "pet-luna" && item.status === "active");
  const appointment = state.appointments.at(-1);
  return `<article class="card card-pad"><div class="card-title"><div><span class="mini-label">Applicable guidance</span><h3>Active Care Plans</h3><p>Clinician-authored and versioned. The demo never silently merges them.</p></div><span class="state state-green">${plans.length} active</span></div>${plans.map((plan) => { const version = plan.versions.find((item) => item.status === "active"); return `<div class="plan-row"><div><strong>${esc(plan.context)}</strong><small>Version ${version.version} · ${esc(version.author)}</small></div><span class="state state-green">active</span></div>`; }).join("")}<div class="notice" style="margin-top:16px"><strong>What AI can do</strong><br />Interpret owner language and summarize context. It cannot diagnose, prescribe, change treatment, dismiss a concern, or override a rule.</div>${appointment ? renderAppointment(appointment) : `<div class="notice blue" style="margin-top:16px"><strong>Optional scheduling handoff</strong><br />Staff can offer a scheduling request after review. Owner confirmation is always required.</div>`}</article>`;
}

function renderAppointment(appointment) {
  const locked = ["accepted", "uncertain", "rejected"].includes(appointment.state);
  return `<div class="outcome ${appointment.state === "uncertain" ? "urgent" : appointment.state === "accepted" ? "routine" : ""}" style="margin-top:16px"><span class="mini-label">Appointment handoff</span><h3>${pretty(appointment.state)}</h3><p>${esc(appointment.message)}${appointment.schedulingOutcome ? ` Outcome: ${esc(appointment.schedulingOutcome)}.` : ""}</p>${!locked ? `<div class="action-row"><button class="btn btn-primary" id="confirm-appointment">Confirm handoff</button><button class="btn btn-secondary" id="reject-appointment">Reject</button></div>` : ""}</div>`;
}

async function confirmSelectedPet(event) {
  event.preventDefault();
  const petId = new FormData(event.target).get("petId");
  const result = await api(`/api/check-ins/${currentCheckIn.id}/confirm`, { method: "POST", body: JSON.stringify({ actionId: `ui-confirm-${currentCheckIn.id}`, ownerId: "owner-alex", petId }) });
  state = result.state;
  currentCheckIn = result.checkIn;
  render();
}

async function submitCurrentCheckIn(event) {
  event.preventDefault();
  const form = new FormData(event.target);
  const observation = form.get("observation") || "";
  const result = await api(`/api/check-ins/${currentCheckIn.id}/submit`, { method: "POST", body: JSON.stringify({ actionId: `ui-submit-${currentCheckIn.id}`, ownerId: "owner-alex", responses: { observation, followUpId: form.get("followUpId") }, aiFlag: form.has("aiFlag"), photo: form.has("photo") ? { name: "owner-recovery-photo.jpg", mimeType: "image/jpeg", sizeKb: 284 } : null }) });
  state = result.state;
  currentCheckIn = result.checkIn;
  render();
}

async function offerAppointment() {
  const source = state.escalations.at(-1) || state.followUps.find((item) => item.petId === "pet-luna");
  const result = await api("/api/appointments/offer", { method: "POST", body: JSON.stringify({ actionId: `ui-offer-${source.id}`, actorId: "staff-nora", actorRole: "Nurse", petId: source.petId, followUpId: source.followUpId || source.id, purpose: "Review follow-up concern" }) });
  state = result.state;
  render();
}

async function confirmAppointment() { await decideAppointment("confirm"); }
async function rejectAppointment() { await decideAppointment("reject"); }
async function decideAppointment(decision) {
  const handoff = state.appointments.at(-1);
  const result = await api(`/api/appointments/${handoff.id}/confirm`, { method: "POST", body: JSON.stringify({ actionId: `ui-confirm-${handoff.id}`, ownerId: "owner-alex", decision }) });
  state = result.state;
  render();
}

function renderStaff() {
  const escalations = state.escalations;
  $("#view-staff").innerHTML = `<div class="grid"><article class="card card-pad"><div class="card-title"><div><span class="mini-label">Veterinary staff queue</span><h2>Escalations with context</h2><p>Delivery is not acknowledgement. A possible concern is not a diagnosis.</p></div><span class="state ${escalations.length ? "state-amber" : "state-green"}">${escalations.length ? `${escalations.length} open` : "clear"}</span></div>${escalations.length ? escalations.map(renderEscalation).join("") : `<div class="empty">No Escalations yet. Run the warning, urgent, or conflict scenario to create one.</div>`}</article><article class="card card-pad"><div class="card-title"><div><span class="mini-label">Staff action log</span><h3>Human control</h3><p>Actions require a current Nurse or Veterinarian role and a reason where appropriate.</p></div></div>${state.staffActions.length ? state.staffActions.slice().reverse().map((action) => `<div class="audit-row"><strong>${esc(pretty(action.type))}<small>${esc(action.actorRole)}</small></strong><small>${esc(action.reason || "No reason required")}</small></div>`).join("") : `<div class="notice">Staff actions will appear here after an Escalation is created.</div>`}<button id="offer-appointment" class="btn btn-secondary" style="margin-top:16px">Offer optional appointment handoff</button></article></div>`;
  document.querySelectorAll("[data-staff-action]").forEach((button) => button.addEventListener("click", () => applyStaffAction(button.dataset.staffAction, button.dataset.type)));
  $("#offer-appointment")?.addEventListener("click", offerAppointment);
}

function renderEscalation(escalation) {
  const urgency = escalation.urgency === "urgent" ? "urgent" : escalation.urgency === "conflict" ? "conflict" : "";
  return `<div class="escalation-row"><div class="escalation-left"><span class="urgency-dot ${urgency}"></span><div><strong>${esc(pet(escalation.petId).name)} · ${esc(pretty(escalation.urgency))}</strong><small>${esc(escalation.concern)} · route: ${esc(escalation.route)}</small><div class="meta-chips"><span class="chip">rule ${esc(escalation.clinicalRuleVersion)}</span><span class="chip">plan ${esc(escalation.carePlanVersionId)}</span><span class="chip">${escalation.supportingContext.photoIds.length} photo link(s)</span></div></div></div><span class="state ${stateClass(escalation.state)}">${esc(pretty(escalation.state))}</span></div><div class="notice ${escalation.state === "uncertain" ? "red" : ""}"><strong>Structured concern</strong><br />${esc(escalation.responseSummary)}<br /><small>${esc(escalation.delivery)} · ${escalation.fallbackInvoked ? "safe fallback invoked" : "supporting context preserved"}</small></div><div class="action-row"><button class="btn btn-secondary" data-staff-action="${escalation.id}" data-type="take-control">Take control</button><button class="btn btn-secondary" data-staff-action="${escalation.id}" data-type="pause">Pause</button><button class="btn btn-primary" data-staff-action="${escalation.id}" data-type="resolve">Resolve with note</button><button class="btn btn-danger" data-staff-action="${escalation.id}" data-type="further-escalate">Further escalate</button></div>`;
}

async function applyStaffAction(escalationId, type) {
  const reason = ["pause", "resolve", "further-escalate"].includes(type) ? window.prompt("Reason for this staff action:", "Reviewed supporting context") : "";
  if (reason === null) return;
  const result = await api(`/api/escalations/${escalationId}/actions`, { method: "POST", body: JSON.stringify({ actionId: `ui-staff-${escalationId}-${type}`, actorId: "staff-nora", actorRole: "Nurse", type, reason }) });
  state = result.state;
  activeView = "staff";
  render();
}

function renderRecord() {
  const record = state.petCareRecord;
  const latest = state.audits.slice().reverse().slice(0, 8);
  $("#view-record").innerHTML = `<div class="record-grid"><div class="metric"><strong>${record.structuredCounts.checkIns}</strong><small>structured Check-ins</small></div><div class="metric"><strong>${record.structuredCounts.warningEvents}</strong><small>Warning Sign events</small></div><div class="metric"><strong>${record.structuredCounts.escalations}</strong><small>Escalations</small></div><div class="metric"><strong>${record.supportingContext.photos}</strong><small>linked Photo Evidence</small></div></div><div class="grid"><article class="card card-pad"><div class="card-title"><div><span class="mini-label">Source of truth</span><h2>Pet-care Record</h2><p>Structured outcomes and state transitions are authoritative. Conversations and photos are linked supporting context.</p></div><span class="state state-green">authoritative</span></div><div class="notice"><strong>Policy state</strong><br />Consent: ${esc(record.policy.consent)} · Contact preference: ${esc(record.policy.contactPreference)} · Retention: ${esc(record.policy.retention)} · Deletion: ${esc(record.policy.deletion)}</div>${state.checkIns.slice().reverse().map((checkIn) => `<div class="plan-row"><div><strong>Check-in ${esc(checkIn.id)}</strong><small>${esc(pet(checkIn.petId)?.name || "identity pending")} · ${esc(checkIn.evaluation?.outcome || checkIn.state)}</small><div class="meta-chips"><span class="chip">plan ${esc(checkIn.carePlanVersionId || "not disclosed")}</span><span class="chip">${checkIn.photos.length} evidence link(s)</span></div></div><span class="state ${stateClass(checkIn.evaluation?.outcome || checkIn.state)}">${esc(pretty(checkIn.evaluation?.outcome || checkIn.state))}</span></div>`).join("") || `<div class="empty">The first check-in will appear after the identity gate.</div>`}</article><article class="card card-pad"><div class="card-title"><div><span class="mini-label">Append-only trail</span><h3>Audit history</h3><p>Actor, time, plan/rule/model version, action identity, and outcome.</p></div></div>${latest.length ? latest.map((entry) => `<div class="audit-row"><strong>${esc(pretty(entry.action))}<small>${esc(entry.actorRole)} · ${esc(entry.outcome)}</small></strong><small>${new Date(entry.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}<br />${esc(entry.carePlanVersionId || "system")}</small></div>`).join("") : `<div class="empty">No audit entries yet.</div>`}</article></div>`;
}

document.querySelectorAll(".scenario").forEach((button) => button.addEventListener("click", () => resetScenario(button.dataset.scenario)));
document.querySelectorAll(".tab").forEach((button) => button.addEventListener("click", () => { activeView = button.dataset.view; render(); }));
load().catch((error) => { document.body.innerHTML += `<div style="padding:20px;color:#b54245">Unable to load demo: ${esc(error.message)}</div>`; });
