use anchor_lang::prelude::*;
use anchor_spl::token::{self, Mint, Token, TokenAccount, burn, Burn};
use crate::errors::VelysError;
use crate::state::Config;

pub fn handler(ctx: Context<Unstake>, lst_amount: u64) -> Result<()> {
    let config = &mut ctx.accounts.config;
    require!(!config.paused, VelysError::Paused);
    require!(lst_amount >= config.min_unstake_lamports, VelysError::InvalidAmount);

    // compute fee
    let fee = (lst_amount as u128)
        .checked_mul(config.fee_bps_unstake as u128)
        .ok_or(ErrorCode::NumericOverflow)?
        .checked_div(10000u128)
        .ok_or(ErrorCode::NumericOverflow)? as u64;

    let net = lst_amount.checked_sub(fee).ok_or(ErrorCode::NumericOverflow)?;

    // Ensure vault has enough
    let vault_lamports = ctx.accounts.vault.to_account_info().lamports();
    require!(vault_lamports >= lst_amount, VelysError::InsufficientVaultLiquidity);

    // Burn LST from user's ATA
    let cpi_accounts = Burn { mint: ctx.accounts.lst_mint.to_account_info(), from: ctx.accounts.user_ata.to_account_info(), authority: ctx.accounts.user.to_account_info() };
    let cpi_ctx = CpiContext::new(ctx.accounts.token_program.to_account_info(), cpi_accounts);
    token::burn(cpi_ctx, lst_amount)?;

    // Transfer net to user and fee to fee_vault
    let ix = anchor_lang::solana_program::system_instruction::transfer(&config.vault, ctx.accounts.user.key, net);
    anchor_lang::solana_program::program::invoke(&ix, &[
        ctx.accounts.vault.to_account_info().clone(),
        ctx.accounts.user.to_account_info().clone(),
    ])?;

    if fee > 0 {
        let ix2 = anchor_lang::solana_program::system_instruction::transfer(&config.vault, &config.fee_vault, fee);
        anchor_lang::solana_program::program::invoke(&ix2, &[
            ctx.accounts.vault.to_account_info().clone(),
            ctx.accounts.fee_vault.to_account_info().clone(),
        ])?;
    }

    // Update totals
    config.total_sol_managed = config.total_sol_managed.checked_sub(net).ok_or(ErrorCode::NumericOverflow)?;
    config.total_lst_supply = config.total_lst_supply.checked_sub(lst_amount).ok_or(ErrorCode::NumericOverflow)?;

    // Update position
    let position = &mut ctx.accounts.position;
    position.deposited_lamports = position.deposited_lamports.checked_sub(net).ok_or(ErrorCode::NumericOverflow)?;
    position.minted_lst = position.minted_lst.checked_sub(lst_amount).ok_or(ErrorCode::NumericOverflow)?;
    position.last_action_ts = Clock::get()?.unix_timestamp;

    emit!(crate::state::UnstakeEvent { owner: *ctx.accounts.user.key, amount: net });

    Ok(())
}

#[error_code]
pub enum ErrorCode {
    #[msg("Numeric overflow")] NumericOverflow,
}

#[event]
pub struct UnstakeEvent {
    pub owner: Pubkey,
    pub amount: u64,
}
