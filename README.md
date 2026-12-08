# VetCo Pet Follow-up

VetCo is a safety-first follow-up system for pets after procedures and during ongoing conditions. It combines structured care plans, owner check-ins, warning-sign detection, and veterinary-staff handoff into one auditable care journey.

> **Repository status:** runnable demo. The implementation is intentionally dependency-light and uses deterministic in-memory mock data so the final task can be demonstrated locally without external services.

## The idea in one picture

```mermaid
flowchart LR
    owner([Owner])
    pet[(Pet-care Record)]
    plan[Care Plan<br/>+ version]
    orch{{Care-plan<br/>orchestrator}}
    agent[Unified<br/>follow-up agent]
    checkin[[Check-in]]
    evidence[/Photo Evidence/]
    rules{Clinician-authored<br/>clinical rules}
    normal([Continue<br/>follow-up])
    urgent([Urgent concern<br/>bypass])
    escalation[[Escalation<br/>with context]]
    nurse[Nurse]
    vet[Veterinarian]
    closed((Clinical closure<br/>or replacement))

    owner -->|confirms identity<br/>and shares update| checkin
    owner -->|optional supporting<br/>photo| evidence
    plan -->|active guidance| orch
    orch -->|schedule, state,<br/>and allowed actions| agent
    agent -->|request and interpret<br/>owner language| checkin
    checkin -->|outcome| rules
    evidence -->|linked context| rules
    rules -->|no warning sign| normal
    rules -->|warning sign| escalation
    rules -->|high-risk concern| urgent
    urgent --> escalation
    escalation -->|review and action| nurse
    nurse -->|clinical ownership,<br/>changes, or further handoff| vet
    nurse -->|resolve, pause,<br/>or modify| orch
    vet -->|author or revise| plan
    normal -->|next scheduled step| orch
    checkin -->|structured outcome,<br/>rule/model versions| pet
    evidence -.->|supporting context| pet
    escalation -->|state and rationale| pet
    orch -->|state transitions| pet
    nurse -->|staff actions| pet
    orch -->|when complete| closed

    classDef actor fill:#fff7ed,stroke:#c2410c,color:#7c2d12,stroke-width:1.5px;
    classDef system fill:#eff6ff,stroke:#2563eb,color:#1e3a8a,stroke-width:1.5px;
    classDef record fill:#ecfdf5,stroke:#059669,color:#064e3b,stroke-width:1.5px;
    classDef safety fill:#fef2f2,stroke:#dc2626,color:#7f1d1d,stroke-width:1.5px;
    classDef outcome fill:#faf5ff,stroke:#9333ea,color:#581c87,stroke-width:1.5px;

    class owner,nurse,vet actor;
    class orch,agent,plan,checkin,evidence system;
    class pet record;
    class rules,urgent,escalation safety;
    class normal,closed outcome;
```

## What VetCo does

1. An authorized owner is confirmed before a sensitive interaction begins.
2. A versioned care plan provides the applicable clinical guidance.
3. The care-plan orchestrator controls scheduling, lifecycle, state transitions, and safety-critical actions.
4. One unified follow-up agent conducts check-ins, understands owner language, and collects optional photo evidence.
5. Clinician-authored rules determine whether an observation is routine, a warning sign, or an urgent concern.
6. Concerns are escalated with their supporting context to a nurse or veterinarian for human review and action.
7. Structured outcomes, warning events, escalation state, and staff actions are recorded in the Pet-care Record.

## Safety boundaries

VetCo keeps clinical accountability with veterinary staff:

- The agent may collect updates, interpret language, summarize context, and flag possible warning signs.
- The agent must not diagnose, prescribe, change treatment, dismiss a concern, or decide clinical severity on its own.
- Clinician-authored Clinical Rules are authoritative for severity and allowed routing.
- Urgent concerns bypass normal follow-up and use a configured escalation path.
- Nurses and veterinarians can take control, pause, modify, resolve, or further escalate a follow-up.

## Domain model

| Concept | Meaning |
| --- | --- |
| **Pet** | The animal receiving care and follow-up through VetCo. |
| **Owner** | A person authorized to care for a Pet or make decisions about its care. |
| **Care Plan** | A clinician-authored plan for monitoring recovery or an ongoing condition. |
| **Care Plan Version** | A dated, immutable revision whose guidance applies to subsequent Check-ins. |
| **Follow-up** | The ongoing care process governed by a Care Plan. |
| **Check-in** | One interaction requesting or receiving an update about a Pet. |
| **Warning Sign** | An observed concern requiring a defined follow-up action; not a diagnosis. |
| **Escalation** | A handoff of a concern and its supporting context to veterinary staff. |
| **Pet-care Record** | The structured source of truth for care-plan state, outcomes, warnings, and escalations. |

See the complete vocabulary in [GLOSSARY.md](GLOSSARY.md).

## Architectural principles

### One follow-up experience, multiple care contexts

Post-operative recovery and chronic-condition monitoring use one unified follow-up agent. The care-plan orchestrator provides the context and keeps workflow behavior deterministic.

### Explicit state and versioned guidance

Care plans are versioned, follow-ups remain separately identifiable, and clinical changes create a new plan instance or version instead of silently rewriting history. Conflicting active plans are routed to staff.

### Structured records over chat history

The Pet-care Record is authoritative. Conversations and photos remain linked supporting context so staff can understand what led to a warning or escalation without confusing a transcript with the medical record.

### Auditable and safe operations

Clinically meaningful actions record the applicable rule and model versions. Actions are idempotent to prevent duplicate check-ins, bookings, or escalations. Failures preserve state, avoid claiming delivery or completion, retry safely, and route unresolved high-risk cases to staff.

## Repository map

```text
.
├── GLOSSARY.md
└── docs/
    └── adr/
        ├── 0001-unified-follow-up-agent.md
        ├── 0002-clinical-safety-and-human-escalation.md
        ├── 0003-versioned-care-plans-and-explicit-follow-up-state.md
        └── 0004-use-structured-care-records-with-auditable-supporting-context.md
```

The architecture decisions are documented as ADRs:

- [ADR 0001 — Unified follow-up agent](docs/adr/0001-unified-follow-up-agent.md)
- [ADR 0002 — Clinical safety and human escalation](docs/adr/0002-clinical-safety-and-human-escalation.md)
- [ADR 0003 — Versioned care plans and explicit follow-up state](docs/adr/0003-versioned-care-plans-and-explicit-follow-up-state.md)
- [ADR 0004 — Structured care records and auditable context](docs/adr/0004-use-structured-care-records-with-auditable-supporting-context.md)

## Current scope

The repository now includes a small Node.js web application in addition to the domain language and architectural guardrails. It is a demo rather than a production clinical system: data resets in memory when the process restarts, and the AI/scheduling integrations are mocked.

## Run the demo locally

Prerequisite: Node.js 20 or newer.

```bash
npm install
npm test
npm start
```

Open [http://localhost:3000](http://localhost:3000). `npm run dev` is an alias for `npm start`.

The automated suite contains 18 tests covering the domain rules, idempotency, audit metadata, safe fallback, authorization guards, and the HTTP request handler.

## Demo walkthrough

1. Start on **Owner experience**. The identity gate shows Luna and Milo but no pet-specific questions.
2. Confirm Luna, select either the post-operative or diabetes Follow-up, then submit a routine observation. Optionally attach mock Photo Evidence and the bounded mock AI interpretation.
3. Use **Possible warning** and submit text containing `redness`, `swelling`, `not eating`, or `vomit`. Open **Staff control room** to review the escalation and take control, pause, resolve, or further escalate it.
4. Use **Urgent + fallback** and submit `bleeding` or `collapsed`. The normal Follow-up is bypassed; the urgent route is shown as uncertain and the safe fallback is visible.
5. Use **Plan conflict** to see incompatible active guidance held for staff rather than silently prioritized.
6. Use **Scheduling uncertain**, create the optional appointment handoff from the staff view, then explicitly confirm it in the Owner view. The result remains `pending/unknown`; the UI never claims an appointment is booked.
7. Open **Pet-care Record** to inspect structured outcomes, linked supporting context, policy state, and append-only audit entries.

All scenarios are mock data. Clinical decisions remain with authorized Nurses and Veterinarians.

The demo server uses a fixed server-side mock session for Alex and Nurse Nora in place of a real identity provider. This keeps the example safe to run locally while leaving the authentication boundary explicit for a production implementation.

When extending the system, keep the glossary and ADRs in sync with behavior. In particular, preserve the distinction between owner-provided evidence, agent interpretation, clinician-authored rules, and veterinary decisions.
