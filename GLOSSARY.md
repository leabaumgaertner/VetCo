# VetCo Pet Follow-up

This context manages owner follow-up for pets after procedures and during ongoing conditions. It coordinates structured care plans, owner check-ins, warning-sign detection, and handoff to veterinary staff.

## People and animals

**Customer**:
The person or organization holding the VetCo account. A customer may be associated with multiple **Pets**.
_Avoid_: User when referring to the VetCo account.

**Owner**:
A person authorized to care for a **Pet** or make decisions about that pet's care.
_Avoid_: Customer when authorization to act for a pet is the relevant distinction.

**Pet**:
The animal receiving care and follow-up through VetCo.
_Avoid_: Patient when referring to the VetCo domain record.

**Nurse**:
An authorized veterinary staff member who receives, reviews, and acts on **Escalations**.
_Avoid_: Support agent when the person is handling clinical follow-up.

**Veterinarian**:
An authorized veterinary clinician who owns or changes clinical guidance and **Care Plans**.
_Avoid_: Doctor when the role needs to be unambiguous in VetCo workflows.

## Follow-up

**Care Plan**:
A clinician-authored plan that defines how a **Pet** is monitored for a procedure recovery or ongoing condition.
_Avoid_: Campaign, reminder sequence, workflow.

**Care Plan Version**:
A dated, immutable revision of a **Care Plan** whose guidance applies to subsequent **Check-ins**.
_Avoid_: Update when historical guidance must remain distinguishable.

**Follow-up**:
The ongoing care process governed by a **Care Plan**, from activation until clinical closure or replacement.
_Avoid_: Case when referring to the overall monitoring process.

**Check-in**:
One interaction in which the agent requests or receives an update from an **Owner** about a **Pet**.
_Avoid_: Session when describing the clinical interaction rather than the technical conversation.

**Warning Sign**:
An owner response, observation, or photo that matches a clinician-defined concern and requires a defined follow-up action.
_Avoid_: Diagnosis, symptom classification when no clinical conclusion has been made.

**Escalation**:
A handoff of a concern and its supporting context to veterinary staff for human review or action.
_Avoid_: Alert when a staff-owned case and action are required.

**Clinical Rule**:
A clinician-authored criterion that maps an observed concern to a severity and an allowed agent or staff action.
_Avoid_: Model decision when the rule is the authoritative source of clinical behavior.

**Photo Evidence**:
A photo submitted by an **Owner** as supporting context for a **Check-in** or **Escalation**.
_Avoid_: Diagnosis, assessment when the image has not been reviewed by veterinary staff.

**Pet-care Record**:
The structured record that is authoritative for a pet's care-plan state, follow-up outcomes, warning events, and escalations.
_Avoid_: Chat history as the source of truth.
