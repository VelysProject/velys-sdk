pub mod initialize;
pub mod stake;
pub mod unstake;
pub mod admin;

use anchor_lang::prelude::*;
use crate::state::*;

#[derive(AnchorSerialize, AnchorDeserialize, Clone)]
pub struct InitializeParams {
    pub fee_bps_stake: u16,
    pub fee_bps_unstake: u16,
    pub min_stake_lamports: u64,
    pub min_unstake_lamports: u64,
}

#[derive(Accounts)]
pub struct Initialize<'info> {
    #[account(mut, signer)]
    pub admin: AccountInfo<'info>,

    /// CHECK: PDA for config
    #[account(init, payer = admin, space = 8 + std::mem::size_of::<Config>(), seeds = [b"config"], bump)]
    pub config: AccountInfo<'info>,

    /// CHECK: Vault PDA (system account)
    #[account(mut, seeds = [b"vault"], bump)]
    pub vault: AccountInfo<'info>,

    /// CHECK: Fee vault PDA (system account)
    #[account(mut, seeds = [b"fee_vault"], bump)]
    pub fee_vault: AccountInfo<'info>,

    /// CHECK: LST mint PDA
    #[account(mut, seeds = [b"lst_mint"], bump)]
    pub lst_mint: AccountInfo<'info>,

    /// CHECK: Mint authority PDA
    pub mint_auth: AccountInfo<'info>,

    pub system_program: Program<'info, System>,
    pub rent: Sysvar<'info, Rent>,
    pub token_program: Program<'info, Token>,
}

#[derive(Accounts)]
pub struct SetPause<'info> {
    pub admin: Signer<'info>,
    #[account(mut, seeds = [b"config"], bump = config_bump, has_one = admin)]
    pub config: Account<'info, Config>,
    pub config_bump: u8,
}

#[derive(Accounts)]
pub struct SetFees<'info> {
    pub admin: Signer<'info>,
    #[account(mut, seeds = [b"config"], bump = config_bump, has_one = admin)]
    pub config: Account<'info, Config>,
    pub config_bump: u8,
}

use anchor_spl::token::{TokenAccount as SplTokenAccount};

#[derive(Accounts)]
pub struct Stake<'info> {
    #[account(mut, signer)]
    pub user: AccountInfo<'info>,

    #[account(mut, seeds = [b"config"], bump = config.config_bump)]
    pub config: Account<'info, Config>,

    /// CHECK: Vault PDA (system account)
    #[account(mut, seeds = [b"vault"], bump = config.vault_bump)]
    pub vault: AccountInfo<'info>,

    /// CHECK: Fee vault PDA (system account)
    #[account(mut, seeds = [b"fee_vault"], bump = config.fee_vault_bump)]
    pub fee_vault: AccountInfo<'info>,

    #[account(mut, seeds = [b"lst_mint"], bump = config.lst_mint_bump)]
    pub lst_mint: Account<'info, Mint>,

    /// CHECK: Mint authority PDA
    pub mint_auth: AccountInfo<'info>,

    #[account(mut)]
    pub user_ata: Account<'info, SplTokenAccount>,

    #[account(init_if_needed, payer = user, space = 8 + std::mem::size_of::<Position>(), seeds = [b"position", user.key().as_ref()], bump)]
    pub position: Account<'info, Position>,

    pub system_program: Program<'info, System>,
    pub token_program: Program<'info, Token>,
    pub rent: Sysvar<'info, Rent>,
}

#[derive(Accounts)]
pub struct Unstake<'info> {
    #[account(mut, signer)]
    pub user: AccountInfo<'info>,

    #[account(mut, seeds = [b"config"], bump = config.config_bump)]
    pub config: Account<'info, Config>,

    /// CHECK: Vault PDA (system account)
    #[account(mut, seeds = [b"vault"], bump = config.vault_bump)]
    pub vault: AccountInfo<'info>,

    /// CHECK: Fee vault PDA (system account)
    #[account(mut, seeds = [b"fee_vault"], bump = config.fee_vault_bump)]
    pub fee_vault: AccountInfo<'info>,

    #[account(mut, seeds = [b"lst_mint"], bump = config.lst_mint_bump)]
    pub lst_mint: Account<'info, Mint>,

    /// CHECK: Mint authority PDA
    pub mint_auth: AccountInfo<'info>,

    #[account(mut)]
    pub user_ata: Account<'info, SplTokenAccount>,

    #[account(mut, seeds = [b"position", user.key().as_ref()], bump)]
    pub position: Account<'info, Position>,

    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct WithdrawFees<'info> {
    pub admin: Signer<'info>,
    #[account(mut, seeds = [b"config"], bump = config_bump, has_one = admin)]
    pub config: Account<'info, Config>,
    /// CHECK: Fee vault
    #[account(mut, seeds = [b"fee_vault"], bump = config.fee_vault_bump)]
    pub fee_vault: AccountInfo<'info>,
    #[account(mut)]
    pub to: AccountInfo<'info>,
    pub system_program: Program<'info, System>,
    pub config_bump: u8,
}
