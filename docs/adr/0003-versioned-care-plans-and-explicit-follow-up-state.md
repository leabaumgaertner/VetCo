# Use versioned care plans with explicit pet and follow-up state

Care plans are created and changed by authorized veterinary staff and are versioned so historical guidance remains traceable. A pet may have multiple active care plans, including post-operative and chronic-condition plans; each follow-up remains separately identifiable, and conflicts are routed to staff. New clinical events create a new plan instance or version rather than silently rewriting history. The system confirms the pet before sensitive interactions and makes actions idempotent to prevent duplicate check-ins, bookings, or escalations.

## Consequences

The agent needs explicit care-plan identity, version, priority, lifecycle, and conflict state. This adds coordination work, but prevents mixed-pet records, duplicate actions, and silent changes to clinical history.
