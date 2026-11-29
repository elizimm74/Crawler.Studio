# Requests between the two AIs

Need a change in a file the other AI owns? Write it here instead of editing it. Add the newest at the top.

Format:

```
## [open] Short title (from: ChatGPT -> Claude)
What you need and why. Example: "The report needs the number of personas on phones vs laptops as a single number for a badge."
```

When it's done, change `[open]` to `[done]` and say where it lives.

---

(no requests yet)

## Retry protection for starting a simulation

The website wizard blocks repeated clicks and preserves an unresolved launch in browser history. To guarantee one debit across concurrent requests, clients and network retries, accept a launch request ID in POST /api/tests and deduplicate it per account inside the start_test transaction. Return the existing test ID on replay, before consuming quota. Existing clients should remain compatible.
