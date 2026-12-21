# Umbu

**Private payments for business accounts on Stellar.**

Umbu connects neobanks and financial apps so their customers can request and send USDC payments across member apps. Each member keeps its own brand and customer relationship. Businesses can pay by link or Umbu tag and share verifiable receipts.

Received balances are held as DeFindex vault shares in a Stellar Private Payments pool. The vault lends on Blend, and businesses can pay onward from the balance they receive.

Built by [TroqPay](https://troqpay.com). **Available on Stellar Testnet with test funds.**

## Try it

- [TroqPay](https://troqpay-app-testnet.up.railway.app/) and [Demo Neobank](https://reference-client-testnet.up.railway.app/) are two apps on the same testnet network.
- The [testnet walkthrough](docs/testnet-walkthrough.md) shows a payment across the two apps, receipts from both sides, and a second payment from the balance received.

## Build on Umbu

| Resource | Use it to |
| --- | --- |
| [SDK guide](docs/sdk-guide.md) and [`@umbufi/sdk`](https://www.npmjs.com/package/@umbufi/sdk) | Add requests, payments, and receipts to an app |
| [Demo Neobank source](apps/reference-client) | See how a member app uses the published SDK |
| [Integration Profile](docs/integration-profile.md) and [OpenAPI](services/network/openapi.json) | Implement the network protocol and API |
| [Testnet discovery](https://network-testnet.up.railway.app/.well-known/umbu.json) | Find the live service settings |

## Develop locally

Requires Node.js 22.18 or later.

```bash
git clone https://github.com/umbufi/umbu.git
cd umbu
npm ci
npm run check
```

See the [deployment guide](docs/reproduce.md) for running your own testnet network.

## Testnet and security

- [Contracts, reconciliation, and test evidence](docs/foundation.md)
- [Trust model](docs/security/threat-model.md), [audit scope](docs/security/audit-scope.md), and [mainnet plan](docs/security/mainnet-plan.md)
- [Security review](docs/security/review-and-scans.md) and [private vulnerability reporting](SECURITY.md)

The testnet deployment is unaudited. The network operator can read payments using the pool's view key.

[Project history](docs/hackmeridian.md) · [Credits and notices](NOTICE) · [Apache 2.0 license](LICENSE)
