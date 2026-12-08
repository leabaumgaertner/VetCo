# Contract: Owner-Confirmed Appointment Handoff

This is a technology-neutral contract for the optional transfer of scheduling intent. It is not a clinical decision contract and it does not make the unified agent an autonomous scheduler.

## Offer

The offer identifies:

- Pet and related Follow-up or Escalation
- scheduling purpose and requesting authorized staff/action
- available scheduling information or next step
- consent/contact-policy result
- expiry and stable logical handoff identity

The offer must state that an appointment is not booked until the scheduling outcome is confirmed.

## Confirmation

1. The Owner explicitly confirms or rejects the offer.
2. Confirmation records the actor, Pet, offer version, time, consent state, and handoff identity.
3. Rejection, expiry, or absent confirmation prevents submission and leaves the appropriate staff-owned state visible.

## Submission and outcome

After explicit confirmation, submit the handoff once using the stable logical identity. Represent the result as one of:

- accepted/confirmed by the scheduling capability;
- declined or unavailable;
- pending/unknown; or
- failed with safe fallback.

The system must not claim that an appointment is booked when the external outcome is pending, unknown, or failed.

## Retry behavior

A retry with the same logical handoff identity must query or advance the existing request rather than create a duplicate booking. Any uncertain outcome remains visible to Owner and staff according to policy.

