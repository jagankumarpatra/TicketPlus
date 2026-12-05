# TicketPlus shared contracts

The [master specification](https://github.com/user-attachments/files/35906234/TicketPlus_Project1_Master_Specification_v4.pdf) describes the overall TicketPlus project.

Shared schemas and pure helpers for TicketPlus services. Amounts are whole INR; split slot zero is reserved for the leader and receives the remainder.

Use Node 22 and pnpm 11.25.0 for development: `pnpm install`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build`. The compiled package targets ES2022. Consumers can pin `github:jagankumarpatra/TicketPlus#v1.0.0`; `prepare` builds it on installation.

The v1.0.0 tag is available for development. Contracts will evolve as service implementations and integration tests expose additional requirements.
