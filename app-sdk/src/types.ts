import { PublicKey } from '@solana/web3.js';

export interface InitializeParams {
  fee_bps_stake: number;
  fee_bps_unstake: number;
  min_stake_lamports: bigint;
  min_unstake_lamports: bigint;
}

export interface ConfigAccount {
  admin: PublicKey;
  paused: boolean;
  lst_mint: PublicKey;
  vault: PublicKey;
  fee_vault: PublicKey;
  mint_auth_bump: number;
  config_bump: number;
  vault_bump: number;
  fee_vault_bump: number;
  lst_mint_bump: number;
  fee_bps_stake: number;
  fee_bps_unstake: number;
  total_sol_managed: bigint;
  total_lst_supply: bigint;
  min_stake_lamports: bigint;
  min_unstake_lamports: bigint;
}
