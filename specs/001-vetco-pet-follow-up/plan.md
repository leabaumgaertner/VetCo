# Implementation Plan: Unified Pet Follow-up System

**Branch**: `main` | **Date**: 2026-12-08 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/001-vetco-pet-follow-up/spec.md`

## Summary

VetCo needs one unified follow-up experience for post-operative recovery and chronic-condition monitoring. The plan separates deterministic care-plan orchestration and clinician-authored Clinical Rules from bounded AI assistance, keeps structured Pet-care Records authoritative, and makes identity, escalation, human control, auditability, consent, retention, idempotency, and failure-safe behavior explicit. Owner Check-ins, veterinary-staff Escalations, and optional appointment scheduling are specified as technology-neutral contracts.

## Technical Context

**Language/Version**: Not selected; the repository has no implementation language constraint.

**Primary Dependencies**: No vendors, frameworks, or libraries selected; capability boundaries are documented in `contracts/`.

**Storage**: A structured Pet-care Record is the source of truth; physical storage technology is deferred.

**Testing**: Contract, state-transition, safety-boundary, audit, idempotency, consent/retention, and failure-injection validation; test tooling is deferred.

**Target Platform**: Not selected; owner, staff, and scheduling interactions are described by observable behavior.

**Project Type**: Domain workflow and integration design for a follow-up system; no runtime implementation exists in this repository.

**Performance Goals**: No numeric target is established. Urgent concerns must bypass normal follow-up and enter the configured urgent route without waiting for an ordinary Check-in step; implementation-specific service targets must be set before build.

**Constraints**: Clinical decisions remain with veterinary staff; clinician-authored rules control severity/routing; Pet identity is confirmed before sensitive interactions; structured records are authoritative; conversations/photos are supporting context; consent, authentication, contact preferences, retention, deletion, auditability, idempotency, and safe failure are mandatory.

**Scale/Scope**: One unified agent, Customers with multiple Pets, concurrent post-operative and chronic-condition Follow-ups, scheduled and Owner-initiated Check-ins, response/photo collection, Warning Sign detection, staff Escalations, and optional Owner-confirmed appointment handoff. Deployment scale is not specified.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### Pre-research gate

- **PASS — Domain language**: The specification and design use the glossary terms and preserve Customer/Owner/Pet and Warning Sign/diagnosis distinctions.
- **PASS — Clinical safety**: AI is bounded to interpretation/summarization/flagging; clinician-authored Clinical Rules determine severity and routing; staff retain clinical decisions.
- **PASS — Deterministic workflow**: The plan assigns activation, scheduling, state transitions, conflict handling, and safety-critical actions to the care-plan orchestrator.
- **PASS — Structured source of truth**: The design makes the Pet-care Record authoritative and links conversations/photos as supporting context.
- **PASS — Identity and privacy**: Identity confirmation, authorization, consent, contact preferences, retention, and deletion are explicit requirements and data-model concerns.
- **PASS — Failure-safe behavior**: Urgent bypass, safe fallback, state preservation, explicit uncertainty, and idempotent retries are required.
- **PASS — Technology neutrality**: No framework, language, database, vendor, or deployment choice is introduced without repository support.

No gate violations require a complexity exception.

## Project Structure

### Documentation (this feature)

```text
specs/001-vetco-pet-follow-up/
├── plan.md              # This file ($speckit-plan command output)
├── research.md          # Phase 0 output ($speckit-plan command)
├── data-model.md        # Phase 1 output ($speckit-plan command)
├── quickstart.md        # Phase 1 output ($speckit-plan command)
├── contracts/           # Phase 1 output ($speckit-plan command)
└── tasks.md             # Phase 2 output ($speckit-tasks command - NOT created by $speckit-plan)
```

### Repository layout

```text
VetCo/
├── GLOSSARY.md
├── docs/
│   └── adr/
│       ├── 0001-unified-follow-up-agent.md
│       ├── 0002-clinical-safety-and-human-escalation.md
│       ├── 0003-versioned-care-plans-and-explicit-follow-up-state.md
│       └── 0004-use-structured-care-records-with-auditable-supporting-context.md
└── specs/
    └── 001-vetco-pet-follow-up/
        ├── plan.md
        ├── research.md
        ├── data-model.md
        ├── quickstart.md
        ├── contracts/
        └── checklists/
```

**Structure Decision**: The repository is currently documentation-only, so this plan does not invent application source directories or a technology-specific layering model. The planning boundary is the feature directory above, with domain entities in `data-model.md`, observable interactions in `contracts/`, and acceptance validation in `quickstart.md`. A future implementation may introduce source and test directories only after selecting its runtime and integration strategy; that choice must preserve the documented domain and safety boundaries.

## Design sequence

1. Establish the structured Pet-care Record, identity/authorization checks, and immutable Care Plan/Clinical Rule version references.
2. Implement deterministic orchestration for activation, scheduling, scheduled/Owner-initiated Check-ins, explicit Follow-up state, and multiple-plan conflict handling.
3. Add bounded owner interaction for structured responses and Photo Evidence, preserving provenance and supporting-context links.
4. Apply clinician-authored rules to produce routine, Warning Sign, urgent, conflict, or uncertain outcomes without autonomous clinical decisions.
5. Add durable Escalations, urgent bypass, staff acknowledgement/control actions, safe fallbacks, and complete audit entries.
6. Add optional Owner-confirmed Appointment Handoff with reconciliation and duplicate-safe retry behavior.
7. Validate consent, contact preferences, retention/deletion policy enforcement, failure injection, and end-to-end scenarios from `quickstart.md`.

No implementation code, migrations, or `tasks.md` are part of this plan artifact set.

## Design artifacts

- [research.md](research.md) resolves technology and integration unknowns without selecting an implementation stack.
- [data-model.md](data-model.md) defines entities, relationships, states, and validation rules.
- [owner-follow-up.md](contracts/owner-follow-up.md) defines the owner interaction boundary.
- [staff-escalation.md](contracts/staff-escalation.md) defines human escalation and staff-control behavior.
- [appointment-handoff.md](contracts/appointment-handoff.md) defines explicit confirmation and scheduling outcomes.
- [quickstart.md](quickstart.md) defines acceptance scenarios and required validation evidence.

## Constitution Check — post-design

- **PASS — Domain language**: All artifacts use glossary terms and avoid equating Warning Signs with diagnoses or Customer with Owner.
- **PASS — Clinical safety**: `contracts/owner-follow-up.md` and `contracts/staff-escalation.md` prohibit autonomous diagnosis, prescription, treatment change, dismissal, and model-selected severity.
- **PASS — Deterministic workflow**: `data-model.md` and the design sequence separate Care Plan Version, Follow-up, Clinical Rule, and explicit states; active-plan conflicts route to staff.
- **PASS — Structured source of truth**: `data-model.md` makes Pet-care Record authoritative and models supporting context separately.
- **PASS — Identity and privacy**: Owner Authorization, identity-pending states, consent/contact policy, retention, and deletion are represented.
- **PASS — Failure-safe behavior**: Contracts require stable operation identities, reconciliation, uncertain outcomes, urgent fallback, and no false delivery/review/booking claims.
- **PASS — Technology neutrality**: The plan contains no unapproved implementation stack or vendor selection.

No post-design gate failures or justified violations remain.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| None | No constitution violations identified. | No complexity exception required. |
