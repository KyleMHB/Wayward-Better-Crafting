# Server-authoritative ordered operations

- Status: Accepted

The server resolves and approves the complete ordered craft or dismantle action sequence. Each incoming action must match the next fingerprint before inventory changes.

This prevents modified, duplicated, reordered, or expired operations from mutating inventory. A rejected action clears the operation.
