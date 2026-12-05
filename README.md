# TicketPlus shared contracts

The [master specification](https://github.com/user-attachments/files/35906234/TicketPlus_Project1_Master_Specification_v4.pdf) describes the overall TicketPlus project.

Shared schemas and pure helpers for TicketPlus services. Amounts are whole INR; split slot zero is reserved for the leader and receives the remainder.

Use Node 22 and pnpm 11.25.0 for development: `pnpm install`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build`. The compiled package targets ES2022. Once this repository has a GitHub remote and a release tag, consumers can pin the tag via a Git URL; `prepare` builds it on installation.

This is an initial contract set, not yet the complete public and internal API contract. CI must run successfully on GitHub before the Phase 0 gate is considered passed.
