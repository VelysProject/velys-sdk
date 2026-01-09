use anchor_lang::prelude::*;
use crate::state::Config;
use crate::errors::VelysError;

pub fn handler_set_pause(ctx: Context<SetPause>, paused: bool) -> Result<()> {
    let config = &mut ctx.accounts.config;
    require!(ctx.accounts.admin.key == &config.admin, VelysError::Unauthorized);
    config.paused = paused;
    emit!(crate::state::PauseEvent { admin: *ctx.accounts.admin.key, paused });
    Ok(())
}

pub fn handler_set_fees(ctx: Context<SetFees>, fee_bps_stake: u16, fee_bps_unstake: u16) -> Result<()> {
    require!(fee_bps_stake <= 1000 && fee_bps_unstake <= 1000, VelysError::FeeTooHigh);
    let config = &mut ctx.accounts.config;
    require!(ctx.accounts.admin.key == &config.admin, VelysError::Unauthorized);
    config.fee_bps_stake = fee_bps_stake;
    config.fee_bps_unstake = fee_bps_unstake;
    emit!(crate::state::FeesUpdatedEvent { admin: *ctx.accounts.admin.key, fee_bps_stake, fee_bps_unstake });
    Ok(())
}

pub fn handler_withdraw_fees(ctx: Context<WithdrawFees>, lamports: u64) -> Result<()> {
    let config = &ctx.accounts.config;
    require!(ctx.accounts.admin.key == &config.admin, VelysError::Unauthorized);

    let fee_vault_lamports = ctx.accounts.fee_vault.to_account_info().lamports();
    require!(fee_vault_lamports >= lamports, crate::errors::VelysError::InsufficientVaultLiquidity);

    **ctx.accounts.fee_vault.to_account_info().try_borrow_mut_lamports()? = fee_vault_lamports.checked_sub(lamports).ok_or(Error::from(ErrorCode::NumericOverflow))?;
    **ctx.accounts.to.try_borrow_mut_lamports()? = ctx.accounts.to.to_account_info().lamports().checked_add(lamports).ok_or(Error::from(ErrorCode::NumericOverflow))?;

    emit!(crate::state::WithdrawEvent { admin: *ctx.accounts.admin.key, to: *ctx.accounts.to.key, amount: lamports });
    Ok(())
}

#[event]
pub struct PauseEvent {
    pub admin: Pubkey,
    pub paused: bool,
}

#[event]
pub struct FeesUpdatedEvent {
    pub admin: Pubkey,
    pub fee_bps_stake: u16,
    pub fee_bps_unstake: u16,
}

#[event]
pub struct WithdrawEvent {
    pub admin: Pubkey,
    pub to: Pubkey,
    pub amount: u64,
}

#[error_code]
pub enum ErrorCode {
    #[msg("Numeric overflow")] NumericOverflow,
}
