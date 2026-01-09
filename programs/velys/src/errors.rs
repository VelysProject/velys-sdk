use anchor_lang::prelude::*;

#[error_code]
pub enum VelysError {
    #[msg("Contract is paused")]
    Paused,

    #[msg("Unauthorized")]
    Unauthorized,

    #[msg("Fee too high")]
    FeeTooHigh,

    #[msg("Invalid amount")]
    InvalidAmount,

    #[msg("Insufficient vault liquidity")]
    InsufficientVaultLiquidity,

    #[msg("Math overflow")]
    MathOverflow,

    #[msg("ATA not found or invalid")]
    InvalidAta,
}
