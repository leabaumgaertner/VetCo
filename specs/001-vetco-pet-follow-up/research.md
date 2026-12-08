# Research: Unified Pet Follow-up System

**Feature**: [spec.md](spec.md)
**Sources**: `GLOSSARY.md`, `docs/adr/0001-unified-follow-up-agent.md` through `docs/adr/0004-use-structured-care-records-with-auditable-supporting-context.md`, `.specify/memory/constitution.md`, and the feature specification.

## Research scope

The repository contains domain and architecture decisions but no implementation stack, runtime, integration definitions, or operational targets. The research phase therefore resolves the planning unknowns by defining technology-neutral behavior and deferring implementation bindings. The ADRs and glossary remain authoritative; no conflicting architectural decision is introduced.

## Decisions

### 1. Keep implementation technology-neutral

**Decision**: Specify domain behavior, state, records, and observable contracts without choosing a language, framework, database, message broker, vendor, or deployment platform.

**Rationale**: The repository is currently an architecture and domain foundation, and the constitution explicitly requires technology-neutral planning where no concrete constraint exists. The plan can still define validation, ownership, idempotency, auditability, and failure behavior.

**Alternatives considered**:

- Choose a conventional web-service stack now — rejected because no repository or constitution constraint supports one.
- Leave interfaces unspecified — rejected because owner, staff, escalation, and scheduling boundaries are safety-relevant and must be reviewable before implementation.

### 2. Use a deterministic care-plan orchestrator with bounded AI assistance

**Decision**: The orchestrator owns activation, scheduling, applicable Care Plan Version selection, explicit Follow-up state transitions, idempotency, and safety-critical actions. AI is limited to language interpretation, summarization, response generation, and possible concern or image-pattern flagging within the applicable plan.

**Rationale**: This directly implements ADR 0001 and ADR 0002. It gives the owner one unified experience while keeping workflow and clinical accountability deterministic.

**Alternatives considered**:

- Separate agents for post-operative and chronic-condition follow-up — rejected because they duplicate the owner and staff experience.
- Model-driven workflow or autonomous clinical decision-making — rejected because it gives an AI model control over safety-critical behavior and clinical accountability.

### 3. Treat identity confirmation and authorization as a gate

**Decision**: Before a sensitive interaction, the system must authenticate the actor, verify authorization to act for the Pet, and explicitly confirm the intended Pet. Failure or ambiguity stops sensitive disclosure and routes to safe handling.

**Rationale**: Customer-to-Pet multiplicity creates a material mixed-record risk. Explicit confirmation is required by ADR 0003 and the feature requirements; guessing from names or conversation context is unsafe.

**Alternatives considered**:

- Infer Pet identity from the most recent conversation or a matching name — rejected because it can disclose or record information against the wrong Pet.
- Confirm identity only at account login — rejected because an account can contain multiple Pets and authorization can change between interactions.

### 4. Model Care Plans, versions, and Follow-ups separately

**Decision**: A Care Plan has immutable Care Plan Versions. A Pet can have multiple active Care Plans and separately identifiable Follow-ups. Each clinically meaningful interaction records the applicable version; conflicting active guidance becomes a staff-owned conflict rather than an automatic choice.

**Rationale**: This is the core of ADR 0003. It preserves historical traceability and prevents a new clinical event from silently rewriting prior guidance.

**Alternatives considered**:

- Keep one mutable plan per Pet — rejected because it loses historical guidance and cannot represent concurrent recovery and chronic-condition monitoring.
- Apply a global priority order to conflicting plans — rejected because the ADR requires conflicts to be routed to staff and no such clinical priority rule is established.

### 5. Store structured Pet-care Records as truth and link supporting context

**Decision**: Structured records own Care Plan state, Follow-up outcomes, Warning Signs, Escalations, staff actions, and audit metadata. Conversation content and Photo Evidence remain linked supporting context with provenance and retention controls.

**Rationale**: ADR 0004 requires the Pet-care Record to be authoritative while preserving the evidence needed for review and audit.

**Alternatives considered**:

- Treat the conversation transcript as the medical record — rejected because it is difficult to query, audit, and distinguish from generated language.
- Store only the final staff outcome — rejected because it obscures what information led to a Warning Sign or Escalation.

### 6. Let Clinical Rules, not AI, determine severity and routing

**Decision**: Clinical Rules are clinician-authored, versioned, and evaluated against structured observations and linked supporting context. AI output may be an input or flag, but it cannot override a rule or create a clinical conclusion. Rules define routine, Warning Sign, urgent, allowed action, and staff route behavior.

**Rationale**: This preserves clinical accountability and makes safety behavior reviewable. A rule evaluation should be reproducible from the recorded inputs and rule version.

**Alternatives considered**:

- Let the model assign severity — rejected by ADR 0002.
- Use hard-coded system severity unrelated to clinician-authored rules — rejected because clinical guidance must be owned and changed by authorized veterinary staff.

### 7. Escalate urgently with a safe, observable handoff

**Decision**: Urgent rule matches bypass normal Follow-up actions and create an urgent Escalation through a configured route. Delivery, acknowledgement, staff action, and unresolved fallback are separate states; the system never claims a handoff succeeded without evidence.

**Rationale**: Urgency changes the allowed workflow, but it does not transfer clinical decision-making to the agent. Separate states support failure-safe recovery and auditability.

**Alternatives considered**:

- Continue the normal check-in and notify staff afterward — rejected because it can delay review of an urgent concern.
- Treat message dispatch as clinical review — rejected because delivery is not acknowledgement or action.

### 8. Make operations idempotent and failure-safe

**Decision**: Check-in creation, evidence attachment, Warning Sign recording, Escalation creation, staff actions, and appointment handoff use stable logical action identities. Retries must converge on one outcome or an explicitly uncertain state. State is preserved on failure and high-risk unresolved work routes to staff.

**Rationale**: ADR 0003 and ADR 0004 explicitly require safe retries, duplicate prevention, state preservation, and no false completion claims.

**Alternatives considered**:

- Retry by creating a new record each time — rejected because it duplicates clinical events and can create duplicate bookings or escalations.
- Mark an operation complete after dispatch — rejected because dispatch does not prove delivery, acknowledgement, or booking.

### 9. Make appointment scheduling a confirmed handoff, not autonomous booking

**Decision**: The system may present an Appointment Handoff offer with purpose, Pet, and context. An explicit Owner confirmation is required before submission. Rejection, expiry, unavailable scheduling, and uncertain completion remain visible states; no booking is claimed without confirmed scheduling outcome.

**Rationale**: This satisfies the feature scope while preserving owner control and preventing an agent from making an unconfirmed external commitment.

**Alternatives considered**:

- Book immediately when staff or a rule suggests scheduling — rejected because the requirement calls for Owner confirmation.
- Ask the agent to select an appointment or provider — rejected because scheduling selection and clinical judgment are not delegated to the agent by the ADRs.

### 10. Apply policy-driven consent, retention, deletion, and audit

**Decision**: Consent, contact preferences, retention, and deletion are explicit policy inputs and state transitions, not hard-coded feature assumptions. Audit entries preserve actor, time, action, applicable plan/rule/model versions, outcome, and reason where relevant. Deletion must preserve required auditability while removing or restricting retained supporting content according to VetCo policy.

**Rationale**: ADR 0004 requires these concerns to be addressed, but the repository does not define policy values. The plan therefore defines enforcement points and records rather than inventing retention periods.

**Alternatives considered**:

- Select a retention period in the plan — rejected because no VetCo policy or legal requirement is provided.
- Delete all supporting context immediately — rejected because it would weaken clinical review and auditability; deletion behavior must follow policy.

### 11. Use durable, reconcilable operation identities at external boundaries

**Decision**: Every state-changing external interaction uses a stable logical operation identity, correlation identity, and request fingerprint or equivalent mismatch check. The contract exposes explicit pending, failed, and uncertain outcomes plus a status/reconciliation path. Reuse of an operation identity with different parameters is rejected.

**Rationale**: A transport acknowledgement does not prove that a side effect occurred. This pattern prevents duplicate Check-ins, Escalations, staff actions, and appointments while allowing an uncertain operation to be reconciled. It applies equally to owner interactions, staff handoffs, and scheduling.

**Alternatives considered**:

- Rely only on transport-level idempotency — rejected because domain-level side effects need their own identity and duplicate rules.
- Return only success/failure — rejected because delivery and processing can be unknown.
- Create a new operation for each retry — rejected because it can duplicate clinical records or bookings.

## Resolved technical-context unknowns

| Unknown | Resolution used by the plan |
|---|---|
| Language and runtime | Not selected; implementation remains technology-neutral. |
| Dependencies and external vendors | Not selected; contracts describe capabilities and outcomes, not products. |
| Storage | Structured Pet-care Record is the source-of-truth capability; physical storage is deferred. |
| Testing tooling | Contract, scenario, state-transition, safety, audit, and failure-injection validation are required; tooling is deferred. |
| Target platform and project type | Not selected; the repository currently contains documentation only. |
| Performance, scale, and availability targets | No repository target exists; implementation must establish service-level targets before build, while urgent routing and safe failure are mandatory behaviors. |

