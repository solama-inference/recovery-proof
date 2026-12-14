![SOLAMA AI — Recovery Proof](docs/header.svg)

[![verify](https://github.com/solama-inference/recovery-proof/actions/workflows/verify.yml/badge.svg?branch=main)](https://github.com/solama-inference/recovery-proof/actions/workflows/verify.yml) [![mainnet](https://github.com/solama-inference/recovery-proof/actions/workflows/mainnet.yml/badge.svg?branch=main)](https://github.com/solama-inference/recovery-proof/actions/workflows/mainnet.yml) · [MIT](LICENSE) · [Releases](https://github.com/solama-inference/recovery-proof/releases)

Recover a missing V3 packet from 63 surviving packets and one parity packet. Check the result against signed Solana data, then verify the underlying XOR identity in Lean.

[Lean source](Recovery.lean) · [First data transaction](https://solscan.io/tx/5Sotk5nH2zTcSoypdyjA18eLP1cKuRzixZ8KjZyL59xrwcLPiybnbzWynkJvBghyzLjv1dFCVUukenp4bVfUKqqj) · [Parity transaction](https://solscan.io/tx/4eRpiUvHbdFe6dReqQrNmq7NB2YLyPkfaPLq2raT6UX4JHChQ2s1FNmCMHC4sD7xytPMaNh9LvtwNTSWThTwuVs6)

## Run the experiment

Use Node.js 24 or later. All inputs are included. No package installation, RPC endpoint or wallet is required.

```sh
node verify.mjs
node --test
```

The verifier authenticates 65 signed messages, removes one data packet from the recovery inputs and compares the reconstructed payload with the held-out original. It repeats the experiment for all 64 possible positions.

![XOR the 63 surviving data packets with parity packet 4335 to recover the 1,020 bytes of data packet 37.](docs/figure.svg)

| Input | Value |
| --- | --- |
| V3 piece | 1 |
| Data indices | 0 through 63 |
| Parity index | 4,335 |
| Payload width | 1,020 bytes |
| Expected result | 64 of 64 single erasures repaired |

The group digest covers the 64 ordered data payloads followed by the parity payload.

```text
05a282677a26860d10218069c9a21a1c5b6db6b72a030c164858a7b037b98377
```

## Check the theorem

![From signed packets to one reconstructed payload](docs/pipeline.svg)

With [Elan](https://github.com/leanprover/elan) installed, the toolchain file selects Lean 4.36.0. The first run may download the compiler. The proof uses only the standard library.

```sh
lean Recovery.lean
```

For an ordered list of equal-width packets, let P be their bitwise XOR. XORing P with every surviving packet cancels each surviving value twice. Only the missing packet remains. The theorem `Solama.recoverOne` proves this for any width. `Solama.v3` instantiates it at 8,160 bits.

## Scope

The theorem assumes intact parity and exactly one missing data packet with all surviving data unchanged. Two missing packets in the same group are outside the guarantee. The Lean proof concerns the algebra. It does not certify the JavaScript implementation, the Solana network, archive completion or model inference.

The fixture contains the first recovery group only. The verifier checks signatures, coordinates and pinned hashes offline. For independent finality checks, compare the signed bytes with successful finalized [getTransaction](https://solana.com/docs/rpc/http/gettransaction) responses. See [SECURITY.md](SECURITY.md).


## Check the mainnet sample

Run `node mainnet.mjs` to compare the first data packet and its parity packet with finalized transactions. The command uses the public Solana mainnet endpoint and makes at most three read-only requests, including a genesis check. There are no retries or private RPC settings.

[GitHub Actions results](https://github.com/solama-inference/recovery-proof/actions/workflows/mainnet.yml) show the check time, slot and transaction links in each successful run summary. The workflow runs on pushes to main and by manual request. A public endpoint may be unavailable or rate-limited. A successful sample covers only the two named transactions.

## License

The [MIT license](LICENSE) applies to the original verification code and Lean proof. It does not grant rights to model weights, transaction fixtures, third-party materials or SOLAMA branding. See [NOTICE.md](NOTICE.md) for upstream terms.
