use crate::instructions::InitializeParams;
use crate::errors::VelysError;
use anchor_lang::prelude::*;
use anchor_spl::token::{self, InitializeMint};
use crate::state::Config;

pub fn handler(ctx: Context<Initialize>, params: InitializeParams) -> Result<()> {
    let fee_bps_stake = params.fee_bps_stake;
    let fee_bps_unstake = params.fee_bps_unstake;

    require!(fee_bps_stake <= 1000 && fee_bps_unstake <= 1000, VelysError::FeeTooHigh);

    let (mint_auth, mint_auth_bump) = Pubkey::find_program_address(&[b"mint_auth"], ctx.program_id);
    let (config_pda, config_bump) = Pubkey::find_program_address(&[b"config"], ctx.program_id);
    let (vault_pda, vault_bump) = Pubkey::find_program_address(&[b"vault"], ctx.program_id);
    let (fee_vault_pda, fee_vault_bump) = Pubkey::find_program_address(&[b"fee_vault"], ctx.program_id);
    let (lst_mint_pda, lst_mint_bump) = Pubkey::find_program_address(&[b"lst_mint"], ctx.program_id);

    // Initialize Config account data
    let mut config = Config::try_from_slice(&ctx.accounts.config.data.borrow())
        .unwrap_or(Config{
            admin: *ctx.accounts.admin.key,
            paused: false,
            lst_mint: *ctx.accounts.lst_mint.key,
            vault: *ctx.accounts.vault.key,
            fee_vault: *ctx.accounts.fee_vault.key,
            mint_auth_bump: mint_auth_bump as u8,
            config_bump: config_bump as u8,
            vault_bump: vault_bump as u8,
            fee_vault_bump: fee_vault_bump as u8,
            lst_mint_bump: lst_mint_bump as u8,
            fee_bps_stake,
            fee_bps_unstake,
            total_sol_managed: 0,
            total_lst_supply: 0,
            min_stake_lamports: params.min_stake_lamports,
            min_unstake_lamports: params.min_unstake_lamports,
        });

    // Write into anchor account
    let mut config_acc: &mut crate::state::Config = &mut *(&mut *ctx.accounts.config.try_borrow_mut_data()? as *mut _ as *mut crate::state::Config);
    config_acc.admin = *ctx.accounts.admin.key;
    config_acc.paused = false;
    config_acc.lst_mint = *ctx.accounts.lst_mint.key;
    config_acc.vault = *ctx.accounts.vault.key;
    config_acc.fee_vault = *ctx.accounts.fee_vault.key;
    config_acc.mint_auth_bump = mint_auth_bump as u8;
    config_acc.config_bump = config_bump as u8;
    config_acc.vault_bump = vault_bump as u8;
    config_acc.fee_vault_bump = fee_vault_bump as u8;
    config_acc.lst_mint_bump = lst_mint_bump as u8;
    config_acc.fee_bps_stake = fee_bps_stake;
    config_acc.fee_bps_unstake = fee_bps_unstake;
    config_acc.total_sol_managed = 0u64;
    config_acc.total_lst_supply = 0u64;
    config_acc.min_stake_lamports = params.min_stake_lamports;
    config_acc.min_unstake_lamports = params.min_unstake_lamports;

    // Initialize mint via CPI to token program
    let cpi_program = ctx.accounts.token_program.to_account_info();
    let cpi_accounts = InitializeMint { mint: ctx.accounts.lst_mint.to_account_info(), rent: ctx.accounts.rent.to_account_info() };
    let cpi_ctx = CpiContext::new(cpi_program, cpi_accounts);

    token::initialize_mint(cpi_ctx, 9, &mint_auth, None)?;

    emit!(crate::state::InitializeEvent {
        admin: *ctx.accounts.admin.key,
    });

    Ok(())
}

#[event]
pub struct InitializeEvent {
    pub admin: Pubkey,
}
