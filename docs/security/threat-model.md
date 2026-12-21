# Threat model, data flow and trust boundaries

Umbu runs on Stellar Testnet with test funds. Each business uses its own wallet in a member app. The network handles requests, settlement confirmation, and receipts across apps.

## Data flow

```mermaid
flowchart LR
  P["Payer app"] -->|"Payment approval"| N["Umbu network"]
  R["Recipient app"] -->|"Signed request"| N
  N -->|"Private settlement"| S["Stellar Testnet"]
  S -->|"Settlement record"| A["Network auditor"]
  A -->|"Confirmation"| N
  N -->|"Signed receipt"| P
  N -->|"Signed receipt"| R
  P -->|"Shared receipt"| V["Receipt verifier"]
  R -->|"Shared receipt and proof of receipt"| V
```

## Trust boundaries

| Boundary | What users rely on |
| --- | --- |
| Company and member app | Companies approve payments through their own wallets. Member apps and their recovery processes must protect wallet access. |
| Network operator | The operator admits accounts to the pool, confirms settlement, and signs receipts. The operator can read private payments with the pool's view key. |
| Stellar and contract dependencies | The settlement relies on Stellar Private Payments, DeFindex, and Blend. Pool activity is public on Stellar and can expose timing and other metadata. |
| Receipt verification | Anyone with a shared link can verify the details included for that payment. The recipient can also include proof of receipt. |

The [testnet foundation](../foundation.md) links to the deployment and checks. The [proposed audit scope](audit-scope.md) and [mainnet plan](mainnet-plan.md) set the conditions for broader use.
