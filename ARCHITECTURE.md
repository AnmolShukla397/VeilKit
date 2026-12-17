# Data boundary

~~~mermaid
flowchart LR
 A[Original HAR in browser memory] --> B[Allowlist transformer]
 B --> C[Local metadata download]
 B -->|Only on Save: metadata copy| D[Authenticated API]
 D --> E[Apply allowlist again]
 E --> F[Owner-scoped SQLite record]
~~~

Browser tests inspect record-creation requests for synthetic secret canaries. API tests separately verify that even a direct raw input is transformed before record/export storage. No capture URL is fetched. Metadata may remain identifying. Account fields, titles and notes are user-entered server data.
