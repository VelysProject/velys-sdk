use anchor_lang::prelude::*;
use anchor_spl::token::{self, Mint, Token, TokenAccount, mint_to, MintTo};
use crate::errors::VelysError;
use crate::state::{Config, Position};

pub fn handler(ctx: Context<Stake>, amount: u64) -> Result<()> {
    // basic checks
    let config = &mut ctx.accounts.config;
    require!(!config.paused, VelysError::Paused);
    require!(amount >= config.min_stake_lamports, VelysError::InvalidAmount);

    // compute fee
    let fee = (amount as u128)
        .checked_mul(config.fee_bps_stake as u128)
        .ok_or(ErrorCode::NumericOverflow)?
        .checked_div(10000u128)
        .ok_or(ErrorCode::NumericOverflow)? as u64;

    let net = amount.checked_sub(fee).ok_or(ErrorCode::NumericOverflow)?;

    // Transfer lamports from user to vault and fee_vault
    let vault_seeds: &[&[u8]] = &[b"vault", &[config.vault_bump]];
    let fee_vault_seeds: &[&[u8]] = &[b"fee_vault", &[config.fee_vault_bump]];

    // transfer net to vault
    let ix = anchor_lang::solana_program::system_instruction::transfer(ctx.accounts.user.key, &config.vault, net);
    anchor_lang::solana_program::program::invoke(&ix, &[
        ctx.accounts.user.to_account_info().clone(),
        ctx.accounts.vault.to_account_info().clone(),
    ])?;

    // transfer fee
    if fee > 0 {
        let ix2 = anchor_lang::solana_program::system_instruction::transfer(ctx.accounts.user.key, &config.fee_vault, fee);
        anchor_lang::solana_program::program::invoke(&ix2, &[
            ctx.accounts.user.to_account_info().clone(),
            ctx.accounts.fee_vault.to_account_info().clone(),
        ])?;
    }

    // Mint LST to user's ATA via mint authority PDA
    let mint_auth = Pubkey::create_program_address(&[b"mint_auth", &[config.mint_auth_bump]], ctx.program_id).map_err(|_| Error::from(ErrorCode::InvalidSeeds))?;

    let cpi_accounts = MintTo {
        mint: ctx.accounts.lst_mint.to_account_info(),
        to: ctx.accounts.user_ata.to_account_info(),
        authority: ctx.accounts.mint_auth.to_account_info(),
    };

    let seeds = &[b"mint_auth", &[config.mint_auth_bump]];
    let signer = &[&seeds[..]];

    let cpi_ctx = CpiContext::new_with_signer(ctx.accounts.token_program.to_account_info(), cpi_accounts, signer);

    token::mint_to(cpi_ctx, net)?;

    // Update config totals
    config.total_sol_managed = config.total_sol_managed.checked_add(net).ok_or(ErrorCode::NumericOverflow)?;
    config.total_lst_supply = config.total_lst_supply.checked_add(net).ok_or(ErrorCode::NumericOverflow)?;

    // Update position
    let position = &mut ctx.accounts.position;
    position.owner = *ctx.accounts.user.key;
    position.deposited_lamports = position.deposited_lamports.checked_add(net).ok_or(ErrorCode::NumericOverflow)?;
    position.minted_lst = position.minted_lst.checked_add(net).ok_or(ErrorCode::NumericOverflow)?;
    position.last_action_ts = Clock::get()?.unix_timestamp;

    emit!(crate::state::StakeEvent { owner: *ctx.accounts.user.key, amount: net });

    Ok(())
}

#[error_code]
pub enum ErrorCode {
    #[msg("Numeric overflow")] NumericOverflow,
    #[msg("Invalid seeds")] InvalidSeeds,
}

#[event]
pub struct StakeEvent {
    pub owner: Pubkey,
    pub amount: u64,
}
