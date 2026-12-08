# VetCo Pet Follow-up Constitution

## Core Principles

### I. Domain language is explicit

Use the terms and distinctions defined in `GLOSSARY.md`. In particular, distinguish Customer, Owner, Pet, Nurse, Veterinarian, Care Plan, Care Plan Version, Follow-up, Check-in, Warning Sign, Escalation, Clinical Rule, Photo Evidence, and Pet-care Record. A change that introduces or changes domain terminology must update the glossary or explain why it does not.

### II. Clinical decisions remain with veterinary staff

The follow-up agent may collect owner updates and photos, interpret language, summarize context, and flag possible Warning Signs. It must not diagnose, prescribe, change treatment, dismiss clinical concerns, or independently determine warning severity. Clinician-authored Clinical Rules are authoritative for severity, routing, and allowed actions. Veterinary staff can take control, pause, modify, resolve, or further escalate a Follow-up.

### III. Workflow behavior is deterministic and stateful

One unified follow-up agent serves post-operative recovery and chronic-condition monitoring. A care-plan orchestrator controls activation, scheduling, safety-critical actions, and explicit state transitions. Care Plans and Care Plan Versions are clinician-authored, versioned, auditable, and never silently rewritten. Multiple active Care Plans are supported; conflicts are routed to staff.

### IV. Structured records are the source of truth

Structured Pet-care Records are authoritative for care-plan state, Follow-up outcomes, Warning Signs, Escalations, and staff actions. Conversations and Photo Evidence are linked supporting context, not substitutes for structured records. Clinically meaningful actions record the applicable rule and model versions.

### V. Identity, consent, and privacy are required

The system must authenticate authorized Owners, explicitly confirm Pet identity before sensitive interactions, respect consent and contact preferences, and address retention and deletion according to VetCo policy. Access and disclosure must be limited to the authorized Pet and participants.

### VI. Safety takes precedence over convenience

Urgent concerns bypass normal Follow-up and use a configured Escalation path. The system must fail safely: preserve state, avoid claiming delivery or completion when uncertain, retry idempotently, and route unresolved high-risk cases to veterinary staff.

### VII. Keep the design technology-neutral

Planning artifacts must describe behavior, data, boundaries, and externally observable contracts without selecting languages, frameworks, vendors, databases, or deployment patterns unless an existing repository constraint requires the choice.

## Governance

The ADRs in `docs/adr/` and the vocabulary in `GLOSSARY.md` are authoritative design context for this repository. This constitution governs planning and implementation; a conflict must be resolved by documenting an ADR or amending the constitution before implementation proceeds. Every plan must include a constitution check before and after design. No implementation work may bypass the clinical-safety, identity, auditability, or failure-safe gates above.

**Version**: 1.0.0 | **Ratified**: 2026-12-08 | **Last Amended**: 2026-12-08
