# Feature Specification: Unified Pet Follow-up System

**Feature Branch**: `main`

**Created**: 2026-12-08

**Status**: Draft

**Input**: User description: Create a unified VetCo follow-up system for post-operative recovery and chronic-condition monitoring, with owner check-ins, photo collection, warning-sign detection, veterinary-staff escalation, and optional appointment-scheduling handoff.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Owner completes a safe follow-up check-in (Priority: P1)

An authorized Owner receives or initiates a Check-in for one of their Pets, confirms the Pet identity, answers the applicable care-plan questions, and optionally provides Photo Evidence. The system records the structured outcome and keeps the conversation and photos linked as supporting context.

**Why this priority**: Reliable collection of owner observations is the foundation for both recovery follow-up and chronic-condition monitoring.

**Independent Test**: Start a scheduled Check-in for a Customer with multiple Pets, confirm one Pet, submit answers and an optional photo, and verify that the structured Pet-care Record identifies the correct Pet, Follow-up, and Care Plan Version.

**Acceptance Scenarios**:

1. **Given** an authorized Owner has access to multiple Pets, **When** a sensitive Check-in begins, **Then** the system explicitly confirms the intended Pet before revealing or accepting Pet-specific follow-up content.
2. **Given** the Pet identity is confirmed and an active Care Plan applies, **When** the Owner submits responses and an optional photo, **Then** the system records the Check-in outcome and links the conversation and Photo Evidence to the Pet-care Record.
3. **Given** the Owner cannot confirm the Pet or authorization is uncertain, **When** the interaction requests sensitive information, **Then** the system withholds the sensitive interaction and routes the unresolved identity issue to the configured safe handling path.

### User Story 2 - Care-plan guidance drives scheduled and owner-initiated follow-up (Priority: P1)

Veterinary staff author and activate a versioned Care Plan for a procedure recovery or ongoing condition such as diabetes. The system uses the applicable Care Plan Version to schedule Check-ins and also accepts Owner-initiated Check-ins without mixing separate Follow-ups.

**Why this priority**: A single, predictable follow-up experience must support different clinical contexts without allowing the agent to invent workflow behavior.

**Independent Test**: Create separate active post-operative and chronic-condition Follow-ups for one Pet, activate their Care Plan Versions, trigger a scheduled Check-in and an Owner-initiated Check-in, and verify each interaction remains separately identifiable and references the applicable plan state.

**Acceptance Scenarios**:

1. **Given** an active clinician-authored Care Plan Version exists, **When** its scheduled follow-up time is reached, **Then** the system creates or delivers the configured Check-in according to the plan state.
2. **Given** an Owner initiates a Check-in outside the schedule, **When** the Pet and applicable Follow-up are confirmed, **Then** the system accepts the update while preserving the scheduled Follow-up state.
3. **Given** multiple active Care Plans apply to the same Pet and their guidance conflicts, **When** the system detects the conflict, **Then** it routes the conflict to veterinary staff and does not silently choose one plan.
4. **Given** a Care Plan is changed, **When** a new version becomes applicable, **Then** prior Check-ins remain traceable to the historical version and future Check-ins use the new version.

### User Story 3 - Possible concerns are detected and escalated safely (Priority: P1)

The unified agent interprets Owner language and may flag possible patterns in Photo Evidence, then evaluates the observation against clinician-authored Clinical Rules. Routine observations continue the configured Follow-up; Warning Signs are escalated with context; urgent concerns bypass normal follow-up.

**Why this priority**: Clinical safety and timely human review are more important than automation convenience.

**Independent Test**: Submit representative routine, warning, and urgent observations against configured Clinical Rules and verify the resulting state, routing, human ownership, and record entries without allowing the agent to diagnose or prescribe.

**Acceptance Scenarios**:

1. **Given** a response does not match a configured Warning Sign, **When** the Check-in is evaluated, **Then** the system records the outcome and continues only with actions allowed by the active Care Plan.
2. **Given** a response or Photo Evidence matches a clinician-defined Warning Sign, **When** the rule is applied, **Then** the system creates an Escalation with the response, supporting context, applicable rule version, and required staff route.
3. **Given** an observation meets the configured urgent threshold, **When** it is identified, **Then** normal follow-up is bypassed and the configured urgent Escalation path is used.
4. **Given** the agent has only an interpretation or possible image pattern, **When** no Clinical Rule authorizes a clinical action, **Then** the system presents it as a possible concern for human review and does not diagnose, prescribe, change treatment, or dismiss the concern.

### User Story 4 - Veterinary staff review and control follow-up (Priority: P1)

Nurses and Veterinarians receive Escalations with auditable supporting context, review the concern, and take control of the Follow-up by pausing, modifying, resolving, or further escalating it.

**Why this priority**: Human veterinary ownership is required for clinical decisions and safe exception handling.

**Independent Test**: Open an Escalation as an authorized Nurse or Veterinarian, review its structured and supporting context, perform each permitted staff action, and verify the Follow-up and Pet-care Record state transitions.

**Acceptance Scenarios**:

1. **Given** an Escalation is assigned to veterinary staff, **When** the staff member opens it, **Then** the system shows the structured concern, supporting conversation and photos, applicable Care Plan Version, rule/model versions, and audit history.
2. **Given** a Nurse or Veterinarian takes control, **When** they pause, modify, resolve, or further escalate the Follow-up, **Then** the system records the actor, action, time, reason where required, and resulting state.
3. **Given** an Escalation cannot be delivered or remains unresolved at high risk, **When** the failure or timeout is detected, **Then** the system preserves the concern and routes it through the configured safe fallback without claiming successful human review.

### User Story 5 - Owner confirms an optional appointment handoff (Priority: P2)

When veterinary staff or an allowed Care Plan action offers an appointment handoff, the Owner reviews the proposed scheduling action and explicitly confirms it before the system treats the appointment request as authorized.

**Why this priority**: Scheduling can reduce friction after review, but must not create an unconfirmed booking or replace clinical judgment.

**Independent Test**: Offer an appointment handoff, exercise confirmation, rejection, expiration, duplicate retry, and unavailable-scheduling cases, and verify that only an explicit confirmation authorizes the handoff and that uncertain outcomes remain visible.

**Acceptance Scenarios**:

1. **Given** an appointment handoff is offered, **When** the Owner explicitly confirms it, **Then** the system records the confirmation and submits the configured handoff exactly once or reports that the outcome is uncertain.
2. **Given** the Owner rejects or does not confirm the offer, **When** the offer expires or is declined, **Then** no appointment is claimed as booked and the Follow-up remains in the appropriate staff-owned state.
3. **Given** a scheduling handoff is retried after an uncertain failure, **When** the same request is retried, **Then** the system uses the same logical action identity to prevent duplicate bookings or duplicate claims.

### Edge Cases

- A Customer has multiple Pets with similar names or incomplete identity data; the system must not guess the Pet.
- Multiple active Care Plans produce incompatible instructions; the conflict must be visible to staff before conflicting actions proceed.
- A Care Plan Version is replaced while a Check-in is in progress; the system must preserve which version governed the interaction.
- An Owner submits a photo without text, a text response without a photo, an unreadable photo, or multiple photos; the system records what was received and does not infer a clinical conclusion from absence of evidence.
- The AI interpretation is uncertain, unavailable, or inconsistent with a Clinical Rule; the clinician-authored rule and safe fallback govern.
- An urgent Escalation route is unavailable, delivery is delayed, or a staff acknowledgement cannot be confirmed; state must be preserved and unresolved risk routed to the configured fallback.
- A message, Check-in, Escalation, or scheduling handoff is retried; duplicate clinical records, bookings, and escalations must not be created.
- Consent is withdrawn, contact preferences prohibit a channel, or a retention/deletion request applies; the system must honor the applicable policy and record the resulting operational state.
- A staff member loses authorization while viewing or acting on an Escalation; the action must not be completed without current authorization.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST provide one unified follow-up experience for post-operative recovery and chronic-condition monitoring, including conditions such as diabetes.
- **FR-002**: The system MUST model a Customer as potentially associated with multiple Pets and MUST keep each Pet's Follow-ups separately identifiable.
- **FR-003**: The system MUST authenticate an authorized Owner and explicitly confirm Pet identity before a sensitive interaction or disclosure.
- **FR-004**: The system MUST support scheduled Check-ins and Owner-initiated Check-ins while preserving the state and identity of each Follow-up.
- **FR-005**: The system MUST collect structured Owner responses and optional Photo Evidence and link the supporting conversation and photos to the corresponding Pet-care Record.
- **FR-006**: The system MUST use clinician-authored, versioned Care Plans and Clinical Rules as the authoritative source for applicable guidance, Warning Sign severity, routing, and allowed actions.
- **FR-007**: The system MUST support multiple active Care Plans for one Pet and MUST route conflicting active-plan guidance to veterinary staff without silently selecting a plan.
- **FR-008**: The system MUST preserve immutable Care Plan Version history and identify which version governed each clinically meaningful Check-in, Warning Sign, Escalation, and staff action.
- **FR-009**: The system MAY use AI to interpret Owner language, summarize context, and flag possible concerns or image patterns, but MUST NOT use AI output to diagnose, prescribe, change treatment, dismiss a concern, or override a Clinical Rule.
- **FR-010**: The system MUST create an Escalation with structured concern data and auditable supporting context when a clinician-authored rule identifies a Warning Sign.
- **FR-011**: The system MUST bypass normal Follow-up for urgent concerns and use the configured urgent Escalation path.
- **FR-012**: The system MUST allow authorized Nurses and Veterinarians to review Escalations and take control, pause, modify, resolve, or further escalate a Follow-up.
- **FR-013**: The system MUST treat the structured Pet-care Record as authoritative for Care Plan state, Follow-up outcomes, Warning Signs, Escalations, and staff actions; conversations and Photo Evidence MUST remain supporting context.
- **FR-014**: The system MUST record clinically meaningful actions with the responsible actor, time, applicable Care Plan Version, Clinical Rule version, and AI/model version when AI contributed supporting interpretation.
- **FR-015**: The system MUST respect consent, authentication, contact preferences, retention policy, and deletion policy for owner communications, photos, and Pet-care Records.
- **FR-016**: The system MUST preserve state and avoid claiming delivery, review, completion, or booking when an operation's outcome is uncertain.
- **FR-017**: The system MUST make Check-in, Escalation, staff-action, and appointment-handoff operations safely retryable without creating duplicate clinical records, bookings, or escalations.
- **FR-018**: The system MUST support an optional appointment-scheduling handoff only after explicit Owner confirmation and MUST keep the request pending or uncertain when confirmation or handoff completion is absent.
- **FR-019**: The system MUST provide a configured safe fallback for unresolved high-risk concerns, unavailable urgent routes, and failed staff handoffs.

### Key Entities

- **Customer**: The person or organization holding a VetCo account; may be associated with multiple Pets.
- **Owner**: A person authorized to care for a Pet or make decisions about that Pet's care; authorization and consent are relevant to interactions.
- **Pet**: The animal receiving care and follow-up through VetCo.
- **Care Plan**: A clinician-authored plan for monitoring a procedure recovery or ongoing condition.
- **Care Plan Version**: A dated, immutable revision of a Care Plan whose guidance applies to subsequent Check-ins.
- **Follow-up**: The ongoing care process governed by a Care Plan, with explicit lifecycle and state.
- **Check-in**: One interaction in which the system requests or receives an update from an Owner about a Pet.
- **Clinical Rule**: A clinician-authored criterion mapping an observed concern to severity, routing, and allowed action.
- **Warning Sign**: An owner response, observation, or photo that matches a Clinical Rule and requires a defined follow-up action; it is not a diagnosis.
- **Photo Evidence**: A photo submitted by an Owner as supporting context for a Check-in or Escalation.
- **Escalation**: A handoff of a concern and supporting context to veterinary staff for human review or action.
- **Appointment Handoff**: An optional, explicitly confirmed transfer of scheduling intent; it is not a booking until the configured scheduling process confirms the outcome.
- **Pet-care Record**: The structured source of truth for Care Plan state, Follow-up outcomes, Warning Signs, Escalations, and staff actions.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In acceptance testing, 100% of sensitive Check-in scenarios require explicit Pet identity confirmation before Pet-specific information is disclosed or accepted.
- **SC-002**: In acceptance testing, 100% of urgent-rule scenarios bypass normal Follow-up and create a record of the configured urgent Escalation path before any ordinary next-step action is taken.
- **SC-003**: In acceptance testing, 100% of Care Plan changes preserve the prior version and associate subsequent clinically meaningful actions with the correct applicable version.
- **SC-004**: In acceptance testing, 100% of conflicting active Care Plan scenarios are routed to staff without an automated choice between conflicting instructions.
- **SC-005**: In acceptance testing, 100% of Warning Sign and Escalation records include the structured concern, applicable rule version, responsible routing, and links to available supporting context.
- **SC-006**: In acceptance testing, 0 scenarios result in the agent diagnosing, prescribing, changing treatment, dismissing a concern, or claiming a clinical decision without an authorized veterinary staff action.
- **SC-007**: In acceptance testing, repeated delivery or handoff attempts produce at most one logical Check-in, Escalation, staff action, or confirmed scheduling request per action identity.
- **SC-008**: Owners can complete the primary scheduled Check-in journey—including identity confirmation, responses, and optional photo submission—in a usability test without staff assistance in at least 90% of representative scenarios.
- **SC-009**: In failure-injection testing, no unresolved high-risk concern is marked delivered, reviewed, completed, or booked when the system cannot confirm the corresponding outcome.

## Assumptions

- VetCo policy will define the concrete retention, deletion, consent, and contact-preference rules; this feature requires those policies to be enforced but does not invent policy values.
- Authorized veterinary staff and their permissions exist as domain roles; the feature does not define the staff identity provider.
- Clinicians will author and maintain Care Plans, Care Plan Versions, Clinical Rules, severity, routing, and allowed actions outside the autonomous agent behavior.
- A configured urgent Escalation route and safe fallback will be provided before urgent follow-up is enabled.
- Appointment scheduling may be unavailable or asynchronous; the system must represent pending and uncertain handoff outcomes without claiming a booking.
- The implementation may integrate with existing customer, Pet, communication, media, staff, and scheduling capabilities, but this specification does not select technologies or interfaces.
- This feature defines the follow-up domain behavior and safety boundaries; deployment, infrastructure, and implementation mechanics are outside scope.
