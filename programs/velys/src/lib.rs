use anchor_lang::prelude::*;
use anchor_spl::token::{self, Mint, Token, TokenAccount, mint_to, MintTo, burn, Burn};

pub mod errors;
pub mod state;
pub mod instructions;

use instructions::*;
use state::Config;

declare_id!("3uLmAMcYNZGunWQCUTFjNQwmBDaXgYk9xGN7bNgX3XCy");

#[program]
pub mod velys {
    use super::*;

    pub fn initialize(ctx: Context<Initialize>, params: InitializeParams) -> Result<()> {
        instructions::initialize::handler(ctx, params)
    }

    pub fn set_pause(ctx: Context<SetPause>, paused: bool) -> Result<()> {
        instructions::admin::handler_set_pause(ctx, paused)
    }

    pub fn set_fees(ctx: Context<SetFees>, fee_bps_stake: u16, fee_bps_unstake: u16) -> Result<()> {
        instructions::admin::handler_set_fees(ctx, fee_bps_stake, fee_bps_unstake)
    }

    pub fn stake(ctx: Context<Stake>, amount: u64) -> Result<()> {
        instructions::stake::handler(ctx, amount)
    }

    pub fn unstake(ctx: Context<Unstake>, lst_amount: u64) -> Result<()> {
        instructions::unstake::handler(ctx, lst_amount)
    }

    pub fn withdraw_fees(ctx: Context<WithdrawFees>, lamports: u64) -> Result<()> {
        instructions::admin::handler_withdraw_fees(ctx, lamports)
    }
}
