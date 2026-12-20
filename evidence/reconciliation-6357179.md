# Reconciliation at ledger 6357179

Read on 2026-12-20T23:32:33Z from Stellar testnet. Every invariant holds.

| Check | Result | Detail |
|---|---|---|
| INV-1 | ok | the pool holds 24778.9817211 shares: 24777.9517211 in notes and 1.03 in fees |
| INV-2 | ok | 25179.2133446 shares issued = 400.2315235 in known wallets + 24778.9817211 in the pool + 0.0001 locked |
| INV-3 | ok | the vault manages 25212.2856987 USDC: 0.0199833 idle + 25212.2657154 invested; the strategy holds 25215.3217841 USDC for it, of which 3.0560687 is the fee already separated |
| INV-4 | ok | the vault has 23.3142% of the strategy: 23319.7097636 of its 100023.5560321 bTokens in Blend, worth 25215.3217841 USDC |
| INV-5 | ok | the notes are worth 24810.4896662 USDC of the vault's 25212.278219 USDC |
| INV-6 | ok | a share redeemed for 1.0012926 at ledger 6356131 and for 1.0013131 now |

## Position

- Vault `CCJYJ2W62XUYFDIFDUUBXBV2R3ULSTDAIOHPFVD3OZIO6QKZLJ3WH47B`: 25179.2133446 shares, redeemable for 25212.278219 USDC after fees.
- 25212.2657154 USDC invested through the Blend strategy `CALLOM5I7XLQPPOPQMYAHUWW4N7O3JKT42KQ4ASEEVBXDJQNJOALFSUY`, 0.0199833 idle.
- Pool `CDOZ5P345JQYNLSHJSM7FLCSHSPWPIMMQSZGSLOQKYCYSPEFIZZ5SLAQ`: 24778.9817211 shares; its tree has used 276 of 1,048,576 leaves.
- Allowlist `CAS7NPED43VOIA6PETPOISDHN2K4RHEZHQPYJ7IH3W6YGBCB6ITTQZUZ`: 131 of 1,024 leaves used.

## Lifetimes

| Contract | Whose | Instance (days) | Code (days) |
|---|---|---|---|
| pool `CDOZ5P345JQYNLSHJSM7FLCSHSPWPIMMQSZGSLOQKYCYSPEFIZZ5SLAQ` | ours | 176.7 | 176.8 |
| allowlist `CAS7NPED43VOIA6PETPOISDHN2K4RHEZHQPYJ7IH3W6YGBCB6ITTQZUZ` | ours | 176.7 | 176.8 |
| blocklist `CDRJJF3HI5QTMWBUANG47KH3EEHEUBAMXWXWX7WXLOJKFSJ2FJMQBQ7L` | ours | 176.7 | 176.8 |
| key registry `CDHGWRAWOVUKMYOA3T6P4ZAHNWVIYD7F677Z4UXIHEVYHGTH7WHMDCVX` | ours | 176.7 | 176.8 |
| registry verifier `CAQGU2D5JJWWWCVZALZ4OMQYLSALQOCXJRD5ER6HVY37AWBDTDDFX4KW` | ours | 176.7 | 176.8 |
| pool verifier AB_gvk_T `CBEDR3CF5YBDCCPJM77JXFZW5GFXOSXXT4QKIPCTWB7SMLTNL2ZSGNRJ` | ours | 176.7 | 176.8 |
| vault `CCJYJ2W62XUYFDIFDUUBXBV2R3ULSTDAIOHPFVD3OZIO6QKZLJ3WH47B` | ours | 176.7 | 176.8 |
| Blend strategy `CALLOM5I7XLQPPOPQMYAHUWW4N7O3JKT42KQ4ASEEVBXDJQNJOALFSUY` | third party | 176.8 | 176.8 |
| DeFindex factory `CDSCWE4GLNBYYTES2OCYDFQA2LLY4RBIAX6ZI32VSUXD7GO6HRPO4A32` | third party | 61.2 | 61.2 |
| Blend pool `CCEBVDYM32YNYCVNRXQKDFFPISJJCV557CDZEIRBEE4NCV4KHPQ44HGF` | third party | 105.5 | 168.9 |
| USDC `CAQCFVLOBK5GIULPNZRGATJJMIZL5BSP7X5YJVMGCPTUEPFM4AVSRCJU` | third party | 105.5 | built in |

| Entry | Days |
|---|---|
| pool tree (State) | 176.7 |
| pool admin | 176.7 |
| allowlist tree (State) | 176.7 |
| allowlist next index | 176.7 |
| vault position in the strategy (VaultPos) | 116.7 |
| key registration of pp-test-a | 4.7 |
| key registration of pp-test-b | 4.7 |

## Warnings

- key registration of pp-test-a expires in 4.7 days
- key registration of pp-test-b expires in 4.7 days
