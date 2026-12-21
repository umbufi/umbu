# Proposed external audit scope

Umbu is unaudited and runs on Stellar Testnet. The [internal sprint review](review-and-scans.md) records the first round of security checks. An external audit would cover a pinned release candidate and its deployment configuration before a mainnet pilot.

| Area | Scope |
| --- | --- |
| Payment lifecycle | Account authorization, signed requests and sends, expiry and replay protection, settlement, receipts, and recovery. |
| Accounting | Vault and pool share accounting, reconciliation, usage metering, and partner fees. |
| Privacy and operations | The operator's access, how payment data is shared, controls for privileged roles and keys, and incident response. |
| Dependencies | The Stellar Private Payments version and deployed DeFindex and Blend contracts, their audit coverage, and the integration assumptions Umbu relies on. |

The audit should identify the exact code, dependencies, and deployment under review. Issues that block the pilot must be addressed and rechecked before it starts. [Trust model](threat-model.md) · [Mainnet criteria](mainnet-plan.md)
