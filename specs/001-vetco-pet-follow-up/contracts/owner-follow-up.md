# Contract: Owner Follow-up Interaction

This is a technology-neutral interaction contract between an authorized Owner and the unified follow-up experience. It describes observable behavior, not a transport or API format.

## Start or resume a Check-in

### Required context

- authenticated actor identity
- intended Pet identity or a set of candidates requiring confirmation
- Owner Authorization and consent/contact-policy result
- Follow-up identity when resuming an existing interaction
- origin: scheduled or Owner-initiated
- applicable Care Plan Version, if identity and authorization are already valid
- stable logical action identity for safe retry

### Behavior

1. If authorization or Pet identity is missing/ambiguous, return an identity-pending or blocked result and do not reveal sensitive Pet-specific content.
2. If identity and authorization are valid, present only the questions and allowed actions from the applicable Care Plan Version.
3. Accept structured Owner Responses and optional Photo Evidence with provenance and consent/retention state.
4. Preserve the interaction state if the channel fails or the outcome is uncertain; do not claim submission or delivery without confirmation.

## Submit a Check-in

The result must identify:

- Pet, Follow-up, Care Plan Version, and Check-in
- received responses and Photo Evidence references
- structured evaluation result: routine, Warning Sign, urgent, conflict, blocked, or uncertain
- applicable Clinical Rule version and AI/model version when AI contributed interpretation
- next allowed action or Escalation reference
- audit/correlation identity and delivery/submission outcome

## Safety guarantees

- The interaction never returns a diagnosis, prescription, treatment change, or dismissal as an agent decision.
- A possible AI concern is labeled as a possible concern and is evaluated through clinician-authored rules or routed for human review.
- Urgent outcomes bypass ordinary follow-up actions and use the configured urgent Escalation path.
- A response or photo cannot be associated with a different Pet after submission.

## Retry behavior

Repeating a request with the same logical action identity returns the existing Check-in or its current uncertain state. It must not create a duplicate Check-in, Warning Sign, or Photo Evidence record.

