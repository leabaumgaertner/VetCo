# Use the structured pet-care record as the source of truth

Structured care-plan state, check-in outcomes, warning events, escalation state, and staff actions will be written to VetCo's **Pet-care Record**. Conversations and **Photo Evidence** remain linked supporting context rather than the authoritative medical record. The system must authenticate authorized owners, respect consent and contact preferences, record clinically meaningful actions and rule/model versions, and follow VetCo policy for retention and deletion. Failures must preserve state, avoid claiming delivery or completion, retry safely, and route unresolved high-risk cases to staff.

## Considered Options

- Treat the conversation transcript as the medical record.
- Store only the final nurse outcome and discard intermediate evidence.

Those alternatives weaken auditability, make handoffs harder, and obscure what information led to a warning or escalation.
