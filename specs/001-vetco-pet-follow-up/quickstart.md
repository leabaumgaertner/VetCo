# Quickstart Validation Guide: Unified Pet Follow-up System

This repository currently contains the domain foundation and planning artifacts, not an executable implementation. Therefore this guide defines the runnable acceptance scenarios and evidence required for the future implementation's contract/state test harness without selecting a language, framework, database, or deployment platform.

## Prerequisites

1. Read [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), and the three [contracts](contracts/).
2. Prepare a test harness capable of submitting the contract interactions and inspecting the structured Pet-care Record, supporting-context links, and audit entries.
3. Load fixtures for:
   - one Customer with two Pets and one authorized Owner;
   - one active post-operative Care Plan and one active chronic-condition Care Plan for the same Pet;
   - versioned Clinical Rules for routine, Warning Sign, urgent, and conflicting-plan outcomes;
   - a configured urgent route, safe fallback, and optional scheduling capability.
4. Ensure the harness can inject duplicate requests, delivery failures, uncertain outcomes, revoked authorization, withdrawn consent, and unavailable routes.

## Scenario 1: Confirm Pet identity before a sensitive Check-in

1. Start a Check-in for a Customer with two Pets without an explicit Pet confirmation.
2. Verify the interaction is identity-pending and reveals no sensitive Pet-specific content.
3. Confirm the intended Pet as an authorized Owner.
4. Submit a response and optional Photo Evidence.
5. Verify one Check-in references the confirmed Pet, Follow-up, and Care Plan Version, with supporting context links and audit entries.

Expected result: the wrong Pet cannot be selected by inference, and the structured Pet-care Record is authoritative.

## Scenario 2: Scheduled and Owner-initiated Follow-ups

1. Activate a post-operative Care Plan Version and a chronic-condition Care Plan Version for the same Pet.
2. Trigger the scheduled post-operative Check-in.
3. Start an Owner-initiated chronic-condition Check-in before the scheduled interaction is closed.
4. Verify each Check-in has its own Follow-up identity and applicable Care Plan Version.

Expected result: the unified interaction experience does not merge, overwrite, or silently reprioritize the two Follow-ups.

## Scenario 3: Conflict between active Care Plans

1. Configure two active Care Plan Versions whose allowed next actions conflict.
2. Submit an observation that requires the conflicting guidance.
3. Verify the affected Follow-up enters conflict/staff-owned handling and no conflicting action is automatically selected.

Expected result: the conflict and its source versions are visible to staff with an audit entry.

## Scenario 4: Routine, Warning Sign, and urgent outcomes

1. Submit a routine response and verify normal plan-allowed progression.
2. Submit a response matching a Warning Sign Clinical Rule and verify an Escalation with rule version and supporting context.
3. Submit a response matching an urgent rule and verify normal Follow-up is bypassed and the configured urgent route is attempted.
4. Make the urgent route unavailable and verify the safe fallback preserves the concern without claiming delivery or review.

Expected result: the agent does not diagnose, prescribe, change treatment, dismiss a concern, or independently assign severity.

## Scenario 5: Staff control and auditability

1. Open an Escalation as an authorized Nurse.
2. Review structured concern data, conversation/photo context, plan/rule/model versions, and prior audit entries.
3. Take control, pause, resolve, and further escalate separate test Follow-ups.
4. Verify each action records actor, authorization, time, reason where required, resulting state, and audit identity.

Expected result: staff actions are explicit, attributable, and reflected in the Pet-care Record.

## Scenario 6: Confirmed appointment handoff

1. Offer an Appointment Handoff and verify that no booking is claimed.
2. Reject or let the offer expire and verify no scheduling submission occurs.
3. Offer another handoff, explicitly confirm it as the Owner, and submit it.
4. Inject a timeout and retry with the same handoff identity.

Expected result: only explicit confirmation authorizes submission; retry does not create a duplicate booking; pending/unknown outcomes remain visible.

## Scenario 7: Retry, consent, retention, and deletion

1. Submit the same Check-in, Escalation, staff action, and appointment handoff twice with the same logical action identity.
2. Verify each logical action has one record and a converged or explicitly uncertain outcome.
3. Withdraw consent or change contact preferences and verify prohibited communication is not sent.
4. Apply the configured retention/deletion policy to supporting photos and conversation context.
5. Verify required structured/audit records remain available or are restricted according to policy, with deletion state recorded.

Expected result: failures and policy changes do not erase state, create duplicates, or produce false completion claims.

## Validation evidence

For each scenario, retain:

- the submitted contract inputs and resulting observable states;
- Pet-care Record snapshots or equivalent structured assertions;
- supporting-context links and provenance;
- audit entries including plan/rule/model versions;
- delivery, acknowledgement, booking, and uncertainty outcomes; and
- any safe-fallback routing evidence.

Implementation-specific commands and test-runner configuration belong to the implementation phase after a technology choice is made. No `tasks.md` is created by this planning workflow.

