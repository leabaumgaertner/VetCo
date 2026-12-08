# Data Model: Unified Pet Follow-up System

This model is logical and technology-neutral. The structured Pet-care Record is authoritative. Conversation content and Photo Evidence are supporting context linked to structured records.

## Entities

### Customer

Represents the person or organization holding the VetCo account.

- `customer_id`: stable identity
- `pet_ids`: associated Pets; one Customer may have many Pets
- account status and access references, subject to VetCo identity policy

### Owner Authorization

Represents the permission for a person to care for a Pet or make decisions about that Pet's care.

- `owner_id`: authorized person identity
- `pet_id`: target Pet
- authorization status, scope, start/end validity, and provenance
- consent and communication preferences relevant to the interaction

An Owner Authorization is checked before sensitive interactions. Customer association alone does not replace Pet-specific authorization.

### Pet

Represents the animal receiving care and follow-up.

- `pet_id`: stable identity
- `customer_ids` / authorized Owner references
- identity confirmation attributes and status
- linked Pet-care Record

The system must not select a Pet solely from an ambiguous name or recent conversation.

### Care Plan

Represents a clinician-authored plan for a procedure recovery or ongoing condition.

- `care_plan_id`: stable plan identity
- `pet_id`
- care context, such as post-operative recovery or chronic condition
- lifecycle state: draft, active, paused, replaced, or closed
- clinician owner and audit references
- ordered Care Plan Versions

Multiple Care Plans may be active for one Pet.

### Care Plan Version

Represents a dated, immutable revision of a Care Plan.

- `care_plan_version_id`
- `care_plan_id`
- version number and effective interval
- clinician-authored guidance, schedule, allowed actions, and referenced Clinical Rules
- author, creation time, activation time, replacement/closure reason

Once used by a Check-in or clinical action, a version remains available for historical audit.

### Follow-up

Represents the ongoing care process governed by one Care Plan.

- `follow_up_id`
- `pet_id`, `care_plan_id`, and applicable Care Plan Version reference
- lifecycle state: pending activation, active, paused, conflict, staff-controlled, resolved, or closed/replaced
- trigger context, scheduling state, and next allowed action
- conflict references when multiple plans produce incompatible guidance

Each separate recovery or condition-monitoring process remains separately identifiable.

### Clinical Rule

Represents a clinician-authored criterion mapping an observed concern to severity, routing, and allowed action.

- `clinical_rule_id` and immutable `rule_version`
- applicable Care Plan Version or care context
- input criteria and required evidence
- outcome class: routine, Warning Sign, or urgent
- allowed agent behavior, staff route, and fallback route
- author, activation interval, and audit references

The rule version used for an evaluation is recorded with the result.

### Check-in

Represents one interaction in which the system requests or receives an update from an Owner about a Pet.

- `check_in_id` and stable logical action identity
- `pet_id`, `follow_up_id`, `care_plan_version_id`
- origin: scheduled or Owner-initiated
- state: pending, identity-pending, in-progress, submitted, evaluated, escalated, blocked, or failed/uncertain
- requested and received timestamps
- structured responses, submitted Photo Evidence references, and evaluation result
- consent/contact decision and audit references

### Owner Response

Represents a structured answer or observation submitted during a Check-in.

- `response_id`, `check_in_id`, and question/observation key
- normalized value where permitted, original owner wording, and received time
- provenance and interpretation references
- no field may be treated as a diagnosis without an authorized staff action

### Photo Evidence

Represents a photo submitted by an Owner as supporting context.

- `photo_evidence_id`, `pet_id`, `check_in_id`, and optional `escalation_id`
- owner, received time, content metadata, and consent/retention status
- processing status and optional AI interpretation reference
- provenance, access restrictions, and deletion state

AI image output is a possible pattern or flag only; it is not a clinical assessment.

### Warning Sign Event

Represents an observed concern that matches a Clinical Rule and requires a defined action.

- `warning_event_id`, `pet_id`, `follow_up_id`, and `check_in_id`
- matched `clinical_rule_id` and `rule_version`
- structured triggering evidence and linked supporting context
- severity class, event state, and created/updated times
- linked Escalation when human review is required

The entity represents a Warning Sign, not a diagnosis.

### Escalation

Represents a handoff of a concern and supporting context to veterinary staff.

- `escalation_id` and stable logical action identity
- source Check-in/Warning Sign/Follow-up and Pet identity
- urgency, required staff role/route, and safe fallback route
- state: created, queued, dispatched, acknowledged, staff-controlled, resolved, further-escalated, failed, or uncertain
- structured concern, linked conversation and Photo Evidence, and applicable plan/rule/model versions
- timestamps, owner, acknowledgement, resolution, and failure details

Delivery is not acknowledgement; acknowledgement is not resolution.

### Staff Action

Represents a human veterinary action on a Follow-up or Escalation.

- `staff_action_id`, actor, role, and authorization snapshot
- target Follow-up/Escalation and action type: take control, pause, modify, resolve, or further escalate
- reason/clinical note as required by policy
- resulting state, effective time, applicable Care Plan Version, and audit reference

Only authorized Nurses and Veterinarians may perform role-restricted actions.

### Appointment Handoff

Represents optional scheduling intent and its confirmed handoff outcome.

- `appointment_handoff_id` and stable logical action identity
- Pet, Follow-up/Escalation, purpose, and originating staff action or allowed plan action
- state: offered, confirmation-pending, confirmed-by-owner, rejected, expired, submitted, accepted, declined, unavailable, or uncertain
- owner confirmation evidence and time
- scheduling outcome reference and audit entries

An Appointment Handoff is not a booking. The system must not claim a booking without a confirmed external outcome.

### Pet-care Record

Represents the structured source of truth for one Pet's care and follow-up.

- `pet_care_record_id` and `pet_id`
- references to active/historical Care Plans and Follow-ups
- structured Check-in outcomes, Warning Sign Events, Escalations, and Staff Actions
- links to supporting conversation and Photo Evidence
- audit entries, policy decisions, and retention/deletion state

### Audit Entry

Represents an auditable clinically meaningful action or state change.

- `audit_entry_id`, actor or system role, timestamp, and action
- target entity and prior/resulting state
- applicable Care Plan Version, Clinical Rule version, and AI/model version when relevant
- reason, correlation/action identity, outcome, and failure/uncertainty detail

Audit entries must be append-oriented and protected according to VetCo policy.

## Relationships

```text
Customer 1 ── * Pet
Owner Authorization * ── 1 Pet
Pet 1 ── 1 Pet-care Record
Pet 1 ── * Care Plan
Care Plan 1 ── * Care Plan Version
Care Plan 1 ── * Follow-up
Follow-up 1 ── * Check-in
Care Plan Version 1 ── * Check-in
Clinical Rule 1 ── * Warning Sign Event
Check-in 1 ── * Owner Response
Check-in 1 ── * Photo Evidence
Check-in 1 ── * Warning Sign Event
Warning Sign Event 1 ── * Escalation
Escalation 1 ── * Staff Action
Follow-up 1 ── * Appointment Handoff
All clinically meaningful entities 1 ── * Audit Entry
```

## State and validation rules

1. Sensitive Check-in states cannot advance past identity-pending without current Owner Authorization and explicit Pet confirmation.
2. A Check-in references one Pet, one Follow-up, and the Care Plan Version governing that interaction; it cannot be reassigned silently.
3. A Care Plan Version is immutable after activation. A clinical change creates a new version or plan instance.
4. Conflicting active Care Plans place the affected Follow-up in conflict/staff-owned handling until resolved; no silent priority is applied.
5. Clinical severity and routing come from the recorded Clinical Rule version. AI interpretation cannot create an autonomous clinical decision.
6. Urgent Warning Sign Events bypass ordinary next-step actions and require an urgent Escalation route and fallback.
7. Conversations and Photo Evidence are supporting context and must retain provenance, access control, consent/retention state, and links to the structured record.
8. State-changing operations use stable logical action identities; a retry may return the existing outcome or an uncertain state, but must not create a duplicate.
9. Appointment Handoff confirmation is a prerequisite to submission; a submitted handoff is not a confirmed booking.
10. Failed, delayed, or uncertain operations preserve the last known state and cannot be represented as delivered, reviewed, resolved, completed, or booked without evidence.

