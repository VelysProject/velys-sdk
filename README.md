# VELYS — Liquid Staking Protocol (Local Dev)

✨ Overview

VELYS is a minimal, production-minded liquid staking protocol for local development and testing. Users deposit SOL into a program-controlled vault and receive LST (Liquid Staking Token). Unstaking burns LST and returns SOL from the vault. The protocol charges configurable fees (bps) for stake / unstake and supports admin controls (pause, fee update, fee withdrawal).

---

## ✅ Quickstart (local development)

Prerequisites (install first):
- Node.js + npm (v16+ recommended)
- Rust + cargo (rustup)
- Solana CLI (solana-test-validator)
- Anchor CLI (anchor)

Short commands (run step-by-step below in full):

1) Install Node deps

```bash
npm install              # root
cd app-sdk && npm install; cd ..
cd scripts && npm install; cd ..
```

2) Generate program keypair and set program id (real, not placeholder)

```bash
solana-keygen new --no-bip39-passphrase -o target/deploy/velys-keypair.json
node ./scripts/set_program_id.cjs target/deploy/velys-keypair.json
```

This prints the program pubkey and updates both `programs/velys/src/lib.rs` (`declare_id!("<PUBKEY>")`) and `Anchor.toml`.

3) Start local validator

Option A (recommended):
```bash
anchor localnet
```
Option B:
```bash
solana-test-validator --reset &
export ANCHOR_PROVIDER_URL=http://127.0.0.1:8899
```

4) Build program (generates IDL)

```bash
npm run build:program   # invokes `anchor build`
```
- Generated IDL will be at `target/idl/velys.json`.

5) Deploy (to localnet)

```bash
anchor deploy --provider.cluster localnet
```

6) Run tests

```bash
npm run test
```
This runs Anchor mocha tests in `tests/velys.spec.ts` (initialize, stake, unstake, withdraw fees flows).

7) SDK & Scripts

Build the SDK:
```bash
npm run sdk:build
```
Run example scripts:
```bash
npm run scripts:run   # runs 01_initialize via ts-node (root package.json)
# or from the scripts folder:
cd scripts && npm run init
cd scripts && npm run stake
cd scripts && npm run unstake
```

---

## 🔧 Installation details & troubleshooting

1) Install Rust & Cargo (macOS):
```bash
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
source $HOME/.cargo/env
rustup update stable
```

2) Install Solana CLI:
```bash
sh -c "$(curl -sSfL https://release.solana.com/stable/install)"
export PATH="$HOME/.local/share/solana/install/active_release/bin:$PATH"
```

3) Install Anchor CLI (requires cargo):
```bash
cargo install --git https://github.com/coral-xyz/anchor --tag v0.34.0 anchor-cli --locked
```

4) Common issues:
- "anchor: command not found" → ensure `cargo` is installed and $HOME/.cargo/bin is on PATH.
- Rust compile errors during `anchor build` → paste the Rust compiler errors into an issue here and I will patch code.

---

## Protocol Reference (Detailed)

### PDA seeds (canonical)
- Config PDA: seeds = ["config"], bump stored in `Config.config_bump`
- Vault PDA: seeds = ["vault"], bump stored in `Config.vault_bump`
- Fee Vault PDA: seeds = ["fee_vault"], bump stored in `Config.fee_vault_bump`
- LST Mint PDA: seeds = ["lst_mint"], bump stored in `Config.lst_mint_bump`
- Mint Authority PDA: seeds = ["mint_auth"], bump stored in `Config.mint_auth_bump`
- User Position PDA: seeds = ["position", user_pubkey], bump not stored (derived per owner)

> Always derive PDAs using `Pubkey::find_program_address` on the program ID so bumps are consistent between Rust and the SDK.

### Account layouts (Anchor/Borsh)
- Config (account):
  - admin: Pubkey
  - paused: bool
  - lst_mint: Pubkey
  - vault: Pubkey
  - fee_vault: Pubkey
  - mint_auth_bump: u8
  - config_bump: u8
  - vault_bump: u8
  - fee_vault_bump: u8
  - lst_mint_bump: u8
  - fee_bps_stake: u16
  - fee_bps_unstake: u16
  - total_sol_managed: u64
  - total_lst_supply: u64
  - min_stake_lamports: u64
  - min_unstake_lamports: u64

- Position (account):
  - owner: Pubkey
  - deposited_lamports: u64
  - minted_lst: u64
  - last_action_ts: i64

### Instructions (accounts & args)
- initialize(params: fee_bps_stake:u16, fee_bps_unstake:u16, min_stake_lamports:u64, min_unstake_lamports:u64)
  - Accounts: admin (signer), config (PDA init), vault (PDA), fee_vault (PDA), lst_mint (PDA), mint_auth (PDA), system, rent, token
  - Actions: initializes config, creates mint (decimals=9) with mint authority = `mint_auth`

- set_pause(paused: bool) [admin only]
- set_fees(fee_bps_stake:u16, fee_bps_unstake:u16) [admin only]
- stake(amount: u64)
  - Accounts: user (signer), config, vault, fee_vault, lst_mint, mint_auth, user_ata, position (init_if_needed), system, token, rent
  - Actions: transfer lamports from user -> vault (net) and -> fee_vault (fee); mint net LST to user ATA; update config and position

- unstake(lst_amount: u64)
  - Accounts: user (signer), config, vault, fee_vault, lst_mint, mint_auth, user_ata, position, token, system
  - Actions: burn LST from user ATA; transfer net lamports from vault -> user and fee -> fee_vault; update config and position

- withdraw_fees(lamports: u64) [admin]
  - Accounts: admin (signer), config, fee_vault (PDA), to (account)
  - Actions: transfer lamports from fee vault PDA to `to`

### Fees and safety
- Fee bps are expressed in basis points (bps): fee = amount * fee_bps / 10000
- Max fee bps enforced <= 1000 (10%) to avoid misconfiguration
- Vault liquidity checked on unstake: transaction will fail with `InsufficientVaultLiquidity` if vault lacks funds
- Pausable: admin can pause protocol to prevent stake/unstake during maintenance

---

## SDK Usage (TypeScript)

Install the SDK locally:
```bash
cd app-sdk && npm run build
```

Example usage:

```ts
import { VelysClient } from '@velys/sdk';
import * as anchor from '@coral-xyz/anchor';
import { Keypair, Connection, PublicKey } from '@solana/web3.js';

const connection = new Connection(process.env.ANCHOR_PROVIDER_URL ?? 'http://127.0.0.1:8899');
const wallet = anchor.AnchorProvider.local().wallet;
const programId = new PublicKey('<PROGRAM_PUBKEY>');
const client = new VelysClient({ connection, wallet, programId });

// Derive PDAs:
const [configPda] = client.deriveConfigPda();
const [vaultPda] = client.deriveVaultPda();

// Build and send a stake tx:
const tx = await client.buildStakeTx(1_000_000_000);
await client.send(tx);
```

SDK functions of interest:
- deriveConfigPda(), deriveVaultPda(), deriveFeeVaultPda(), deriveLstMintPda(), deriveMintAuthPda(), derivePositionPda(owner)
- getConfig(), getPosition(owner)
- buildInitializeTx(params), buildStakeTx({amountLamports}), buildUnstakeTx({lstAmount}), buildWithdrawFeesTx
- quoteStake(amount) and quoteUnstake(amount) (uses on-chain config)

---

## Tests & Scripts

- Tests: `tests/velys.spec.ts` uses Anchor mocha. Run `npm run test`.
- Scripts (`scripts/`):
  - `set_program_id.cjs` — update program id after generating keypair
  - `src/01_initialize.ts` — example initialize flow
  - `src/02_stake.ts` — example stake
  - `src/03_unstake.ts` — example unstake

Run scripts with `cd scripts && npm run init` (or `npm run stake`, `npm run unstake`).

---

## Troubleshooting

1) anchor build fails: copy/paste full Rust compiler output here and I will provide a patch.  
2) `anchor: command not found`: install Anchor CLI via cargo and ensure `$HOME/.cargo/bin` is on your PATH.  
3) PDAs mismatched — check that `PROGRAM_ID` matches the keypair used to derive PDAs in scripts and SDK.

---

## Notes & Security

- This repository is a minimal liquid staking model for local development/testing. It is NOT production audited. Review and harden before mainnet deployment (e.g., slashing, validator staking, rebalancing, oracles).
- All accounts and instruction layouts are canonical Anchor/Borsh types to ensure cross-language compatibility.

---

If you'd like, I can now run `anchor build` and `anchor test` here (I can install Rust + Anchor CLI in this environment) — say "install and run here" and I'll attempt it and fix any errors. Otherwise, run the Quickstart steps above and paste failures and I'll triage them step-by-step.

