# Use one unified follow-up agent with a care-plan orchestrator

VetCo will use one follow-up agent for both post-operative recovery and chronic-condition monitoring. A deterministic care-plan orchestrator controls activation, scheduling, state transitions, and safety-critical actions, while the AI model is limited to language understanding, summarization, and response generation within the applicable care plan. This preserves a consistent owner experience without allowing model output to control the workflow directly.

## Considered Options

- Separate agents for post-operative and chronic-condition follow-up.
- A model-driven agent that directly decides the workflow.

The separate-agent approach duplicates owner and staff experiences; the model-driven approach gives an AI model too much control over safety-critical behavior.
