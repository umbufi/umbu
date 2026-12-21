# Security review, scans and remediation log

The team reviewed the Testnet implementation on December 17, 2026. This was an internal sprint review. Umbu remains unaudited.

## Findings and fixes

The team addressed 16 findings and reran the hosted payment and recovery flows.

| Area | Remediation |
| --- | --- |
| Payment authorization | Strengthened checks on who can act on a payment and how settlement is tied to its request. |
| Payment confirmation | Added checks before a payment can be marked confirmed and counted for usage. |
| Account and service boundaries | Tightened access and validation and added regression tests for the fixes. |

## Scans

These are results from the reviewed snapshot. The [current CI workflow](../../.github/workflows/ci.yml) records ongoing checks.

| Check | Result after remediation |
| --- | --- |
| Gitleaks | Zero findings in the working tree and Git history. |
| Dependency audit | The reported dependency findings were resolved in the reviewed snapshot. |
| Semgrep | Workflow references were pinned and the reported false positives were reviewed. |
| Type checking and regression tests | Passed, including 247 tests on the reviewed snapshot. |

Before a mainnet pilot, the [mainnet plan](mainnet-plan.md) calls for production controls and an [external audit](audit-scope.md). The [security policy](../../SECURITY.md) explains how to report concerns privately.
