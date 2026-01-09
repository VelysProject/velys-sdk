use anchor_lang::prelude::*;

#[account]
pub struct Config {
    pub admin: Pubkey,
    pub paused: bool,
    pub lst_mint: Pubkey,
    pub vault: Pubkey,
    pub fee_vault: Pubkey,
    pub mint_auth_bump: u8,
    pub config_bump: u8,
    pub vault_bump: u8,
    pub fee_vault_bump: u8,
    pub lst_mint_bump: u8,
    pub fee_bps_stake: u16,
    pub fee_bps_unstake: u16,
    pub total_sol_managed: u64,
    pub total_lst_supply: u64,
    pub min_stake_lamports: u64,
    pub min_unstake_lamports: u64,
}

#[account]
pub struct Position {
    pub owner: Pubkey,
    pub deposited_lamports: u64,
    pub minted_lst: u64,
    pub last_action_ts: i64,
}
