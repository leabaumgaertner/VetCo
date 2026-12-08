# Contract: Veterinary Staff Escalation

This is a technology-neutral contract for handing concerns to Nurses and Veterinarians.

## Create an Escalation

### Required context

- Pet, Follow-up, and source Check-in/Warning Sign identity
- urgency and matched Clinical Rule version
- structured concern and triggering Owner Response(s)
- linked conversation and Photo Evidence, if available
- applicable Care Plan Version and AI/model version, if AI contributed interpretation
- required staff role/route, urgent route when applicable, and safe fallback
- stable logical action identity

### Required behavior

1. Create one Escalation record in a state that distinguishes creation, dispatch, acknowledgement, staff control, resolution, failure, and uncertainty.
2. For urgent concerns, bypass normal Follow-up progression and attempt the configured urgent route.
3. Preserve the structured concern and supporting context if dispatch, acknowledgement, or staff action fails.
4. Do not mark the Escalation reviewed or resolved merely because a message was sent.

## Staff actions

An authorized Nurse or Veterinarian may, according to role and policy:

- take control of the Follow-up;
- pause the Follow-up;
- modify or replace applicable clinician-authored guidance through the governed Care Plan process;
- resolve the Escalation/Follow-up; or
- further escalate to another staff role or route.

Each action records actor, current authorization, time, reason where required, resulting state, applicable plan/rule/model versions, and audit identity.

## Failure and retry behavior

- Delivery failure or timeout leaves the Escalation unresolved and invokes the configured fallback for the urgency level.
- A retry with the same logical action identity returns the existing Escalation state or advances the same handoff; it does not create a duplicate escalation.
- Staff action retries are idempotent and must not apply the same state change twice.

