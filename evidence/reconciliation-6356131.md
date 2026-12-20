# Reconciliation at ledger 6356131

Read on 2026-12-20T22:05:14Z from Stellar testnet. Every invariant holds.

| Check | Result | Detail |
|---|---|---|
| INV-1 | ok | the pool holds 18786.8185727 shares: 18786.0085727 in notes and 0.81 in fees |
| INV-2 | ok | 19187.0501962 shares issued = 400.2315235 in known wallets + 18786.8185727 in the pool + 0.0001 locked |
| INV-3 | ok | the vault manages 19211.856173 USDC: 0.0199833 idle + 19211.8361897 invested; the strategy holds 19214.7889602 USDC for it, of which 2.9527705 is the fee already separated |
| INV-4 | ok | the vault has 18.81% of the strategy: 17770.734785 of its 94474.5810535 bTokens in Blend, worth 19214.7889602 USDC |
| INV-5 | ok | the notes are worth 18810.2919376 USDC of the vault's 19211.8519597 USDC |
| INV-6 | ok | a share redeemed for 1.0004971 at ledger 6321339 and for 1.0012926 now |

## Position

- Vault `CCJYJ2W62XUYFDIFDUUBXBV2R3ULSTDAIOHPFVD3OZIO6QKZLJ3WH47B`: 19187.0501962 shares, redeemable for 19211.8519597 USDC after fees.
- 19211.8361897 USDC invested through the Blend strategy `CALLOM5I7XLQPPOPQMYAHUWW4N7O3JKT42KQ4ASEEVBXDJQNJOALFSUY`, 0.0199833 idle.
- Pool `CDOZ5P345JQYNLSHJSM7FLCSHSPWPIMMQSZGSLOQKYCYSPEFIZZ5SLAQ`: 18786.8185727 shares; its tree has used 232 of 1,048,576 leaves.
- Allowlist `CAS7NPED43VOIA6PETPOISDHN2K4RHEZHQPYJ7IH3W6YGBCB6ITTQZUZ`: 116 of 1,024 leaves used.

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
| DeFindex factory `CDSCWE4GLNBYYTES2OCYDFQA2LLY4RBIAX6ZI32VSUXD7GO6HRPO4A32` | third party | 61.3 | 61.3 |
| Blend pool `CCEBVDYM32YNYCVNRXQKDFFPISJJCV557CDZEIRBEE4NCV4KHPQ44HGF` | third party | 105.5 | 169.0 |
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
