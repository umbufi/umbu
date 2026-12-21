# Umbu | Instaward SOW completion evidence

## 1. Project and team

| Field | Value |
| --- | --- |
| Submitted project | PrivatePay Network for Stellar Neobanks, now Umbu |
| Team and chapter | TroqPay · Stellar Türkiye |
| Environment | Stellar Testnet · test funds |
| Reviewed implementation | [`e8d428e`](https://github.com/umbufi/umbu/tree/e8d428ee084f333837118dda8f8ca00c744295e4) · [Passing CI](https://github.com/umbufi/umbu/actions/runs/50761372191) |

## 4. Scope of work

1. Deploy a DeFindex vault that lends test USDC on Blend and a private payments pool that uses the vault's shares. Verify the full accounting cycle.
2. Let an international supplier activate receiving, share a signed request with an expiry, and receive a payment into the protected vault balance.
3. Publish the SDK and integration profile, demonstrate A → B → C across two apps, and document fees, trust, security, and mainnet requirements.

## 6. Evidence of completion

[Full demo, 2:34](https://youtu.be/BAP382beYtg) · [Download full demo](https://github.com/umbufi/umbu/releases/download/instaward-evidence-2026-12/umbu-instawards-sow-demo.mp4) · [Download short video, 1:27](https://github.com/umbufi/umbu/releases/download/instaward-evidence-2026-12/umbu-instawards-sow-short.mp4) · [TroqPay Testnet](https://troqpay-app-testnet.up.railway.app/) · [Demo Neobank](https://reference-client-testnet.up.railway.app/)

### Deliverable 1 · Testnet foundation

| Check | Evidence | Expected result |
| --- | --- | --- |
| 1.1 Deployment | [Contract IDs](foundation.md#what-is-deployed) · [Configuration](../deployments/testnet/v2/) · [Reproduction guide](reproduce.md) | The vault lends on Blend and its shares are the pool asset. |
| 1.2 Full cycle | [Transaction record](../evidence/full-run-6300581.md) · [Replay data](../evidence/full-run-6300581.json) · [Accounting and failure tests](foundation.md#where-each-part-is-shown) | Deposit, investment, private payment, withdrawal and redemption are recorded. The companies redeem their full positions and the pool ends at zero. The optional exit of the seed holder is labeled as a simulation. The replay compares 593 values with zero difference. |
| 1.3 Strategy and reconciliation | [Position at ledger 6357179](../evidence/reconciliation-6357179.md) · [Recorded state](../evidence/reconciliation-6357179.json) | The position shows funds invested in Blend. All six reconciliation checks pass. |

### Deliverable 2 · Supplier payment requests

| Check | Evidence | Expected result |
| --- | --- | --- |
| 2.1 Supplier activation | [Signup](../evidence/instaward/screenshots/01-supplier-signup.png) · [Activation](../evidence/instaward/screenshots/02-supplier-activation.png) · [Ready account](../evidence/instaward/screenshots/03-supplier-ready.png) · [Hosted walkthrough](testnet-walkthrough.md) | The German test supplier opens an account in Demo Neobank and can receive through Umbu. The short video starts with accounts already set up. |
| 2.2 Request and settlement | Short video from 0:20 · [Signed request payloads](../evidence/instaward/requests.json) · [Video transaction](https://stellar.expert/explorer/testnet/tx/9e6b7594f9b255bbc1674e67af6f0448a554907582563d9728bf615b7669f4d4) | Northwind's signed `INV-2031` requests 250 test USDC, expires after seven days and is marked `paid`. The SDK verifies the signature and expiry at the recorded payment time. |
| 2.3 Receipts | [Payer receipt](../evidence/instaward/screenshots/04-payer-receipt.png) · [Recipient receipt](../evidence/instaward/screenshots/05-recipient-receipt.png) · [Screenshot transaction](https://stellar.expert/explorer/testnet/tx/3ba7769cb3ccbf456a15ecd674e7fa7470a69b8f8888efbd3ac98dfbfb0ef8df) | Both confirmations can be opened without an account and carry the same transaction hash. The recipient's link includes its proof of receipt. |

### Deliverable 3 · Integration and A → B → C

| Check | Evidence | Expected result |
| --- | --- | --- |
| 3.1 Integration | [SDK 0.4.0](https://registry.npmjs.org/@umbufi%2fsdk/0.4.0) · [Reference client](../apps/reference-client/) · [SDK guide](sdk-guide.md) · [Profile and conformance tests](integration-profile.md#conformance) · [OpenAPI](../services/network/openapi.json) | The independent client uses the published SDK. The profile maps discovery, requests, expiry, replay protection, quotes and fees to tests. |
| 3.2 Multi-hop | [Demo at 1:27](https://youtu.be/BAP382beYtg?t=87) · [Video A → B](https://stellar.expert/explorer/testnet/tx/9e6b7594f9b255bbc1674e67af6f0448a554907582563d9728bf615b7669f4d4) · [Video B → C](https://stellar.expert/explorer/testnet/tx/a8679d6a94deba1c4a3b07e08fbc711afd71a19de18b3f9e1368ff9aecc2e4b9) · Northwind's balance [before](../evidence/instaward/screenshots/06-northwind-received-balance.png), [payment review](../evidence/instaward/screenshots/07-onward-payment-review.png) and [after](../evidence/instaward/screenshots/08-northwind-remaining-balance.png) · [Lumen's receipt](../evidence/instaward/screenshots/09-onward-payment-receipt.png) | Atlas pays Northwind 250 USDC. Northwind pays Lumen 100 USDC and the 0.01 USDC fee from the received balance, leaving 149.99 USDC in Umbu. |
| 3.3 Member economics | [Commercial rules](integration-profile.md#usage-and-revenue) · [Member allocation](../deployments/testnet/v2/members.json) · [Usage and vault fee statement](../evidence/statement-reference-client-2026-11-17-2026-12-17.csv) · Pool fee payouts for [TroqPay](https://stellar.expert/explorer/testnet/tx/d96b4c8b0ac583ca6032ea94248428cdc852a4ce8b5c95e796172ab16e221713) and [Demo Neobank](https://stellar.expert/explorer/testnet/tx/6ef4b58a8918e2e7baf7c93349a59a970dd69fb47d87f70316acec40d9edc27c) | Members keep their customer relationships and pricing. Usage is metered and fees are allocated by the network. The pool fees were paid on Testnet. Vault fees were calculated in the statement. |
| 3.4 Security and mainnet | [Trust boundaries and data flow](security/threat-model.md) · [Audit scope](security/audit-scope.md) · [Scans and remediation](security/review-and-scans.md) · [Mainnet plan](security/mainnet-plan.md) | The sprint evidence covers the internal review and planned external audit. An external audit, mainnet deployment and real funds are outside the SOW. |

### Reviewer notes

The videos and screenshots use separate Testnet runs. The [request archive](../evidence/instaward/requests.json) labels both runs and records their matching hashes. A ledger confirmation establishes transaction status. The app receipts and signed requests provide the private payment details shown in the evidence. The direct payment by tag in the demo is an additional feature. Both SOW payments use supplier requests.

No new wallet or payment is needed to review these records. The chapter lead evaluates each of the three deliverables as evidence present, partial or missing. This report provides the evidence for that review.
