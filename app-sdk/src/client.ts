import * as anchor from '@coral-xyz/anchor';
import { Connection, PublicKey, Keypair, SystemProgram } from '@solana/web3.js';
import { deriveConfigPda, deriveFeeVaultPda, deriveLstMintPda, deriveMintAuthPda, derivePositionPda, deriveVaultPda } from './pdas';
import { InitializeParams } from './types';

export class VelysClient {
  connection: Connection;
  wallet: anchor.Wallet | Keypair;
  programId: PublicKey;
  program: anchor.Program;

  constructor(opts: { connection: Connection; wallet: anchor.Wallet | Keypair; programId: PublicKey; idl?: anchor.Idl; }) {
    this.connection = opts.connection;
    this.wallet = opts.wallet;
    this.programId = opts.programId;
    const provider = new anchor.AnchorProvider(this.connection, this.wallet as any, anchor.AnchorProvider.defaultOptions());
    // Type loosened to support multiple anchor versions in consumers
    this.program = (anchor as any).Program(opts.idl ?? require('../../target/idl/velys.json'), this.programId, provider) as anchor.Program;
  }

  deriveConfigPda() { return deriveConfigPda(this.programId); }
  deriveVaultPda() { return deriveVaultPda(this.programId); }
  deriveFeeVaultPda() { return deriveFeeVaultPda(this.programId); }
  deriveLstMintPda() { return deriveLstMintPda(this.programId); }
  deriveMintAuthPda() { return deriveMintAuthPda(this.programId); }
  derivePositionPda(owner: PublicKey) { return derivePositionPda(owner, this.programId); }

  async getConfig() {
    const [configPda] = this.deriveConfigPda();
    return (this.program.account as any).config.fetch(configPda);
  }

  async getPosition(owner: PublicKey) {
    const [pos] = this.derivePositionPda(owner);
    return (this.program.account as any).position.fetch(pos);
  }

  async buildInitializeTx(params: InitializeParams) {
    const [configPda] = this.deriveConfigPda();
    const [vaultPda] = this.deriveVaultPda();
    const [feeVaultPda] = this.deriveFeeVaultPda();
    const [lstMintPda] = this.deriveLstMintPda();
    const [mintAuth] = this.deriveMintAuthPda();

    const tx = await this.program.methods.initialize(params.fee_bps_stake, params.fee_bps_unstake, new anchor.BN(params.min_stake_lamports), new anchor.BN(params.min_unstake_lamports))
      .accounts({ admin: (this.wallet as any).publicKey, config: configPda, vault: vaultPda, feeVault: feeVaultPda, lstMint: lstMintPda, mintAuth, systemProgram: SystemProgram.programId, rent: anchor.web3.SYSVAR_RENT_PUBKEY, tokenProgram: anchor.utils.token.TOKEN_PROGRAM_ID })
      .transaction();
    return tx;
  }

  async buildStakeTx(amountLamports: number) {
    const [configPda] = this.deriveConfigPda();
    const [vaultPda] = this.deriveVaultPda();
    const [feeVaultPda] = this.deriveFeeVaultPda();
    const [lstMintPda] = this.deriveLstMintPda();
    const [mintAuth] = this.deriveMintAuthPda();
    const userPk = (this.wallet as any).publicKey as PublicKey;
    const [positionPda] = this.derivePositionPda(userPk);
    const userAta = await anchor.utils.token.associatedAddress({ mint: lstMintPda, owner: userPk });

    const tx = await this.program.methods.stake(new anchor.BN(amountLamports)).accounts({ user: userPk, config: configPda, vault: vaultPda, feeVault: feeVaultPda, lstMint: lstMintPda, mintAuth, userAta, position: positionPda, systemProgram: SystemProgram.programId, tokenProgram: anchor.utils.token.TOKEN_PROGRAM_ID, rent: anchor.web3.SYSVAR_RENT_PUBKEY }).transaction();
    return tx;
  }

  async buildUnstakeTx(lstAmount: number) {
    const [configPda] = this.deriveConfigPda();
    const [vaultPda] = this.deriveVaultPda();
    const [feeVaultPda] = this.deriveFeeVaultPda();
    const [lstMintPda] = this.deriveLstMintPda();
    const [mintAuth] = this.deriveMintAuthPda();
    const userPk = (this.wallet as any).publicKey as PublicKey;
    const [positionPda] = this.derivePositionPda(userPk);
    const userAta = await anchor.utils.token.associatedAddress({ mint: lstMintPda, owner: userPk });

    const tx = await this.program.methods.unstake(new anchor.BN(lstAmount)).accounts({ user: userPk, config: configPda, vault: vaultPda, feeVault: feeVaultPda, lstMint: lstMintPda, mintAuth, userAta, position: positionPda, tokenProgram: anchor.utils.token.TOKEN_PROGRAM_ID, systemProgram: SystemProgram.programId }).transaction();
    return tx;
  }

  async quoteStake(amountLamports: number) {
    const config = await this.getConfig();
    const fee = Math.floor(amountLamports * config.fee_bps_stake / 10000);
    return { fee, net: amountLamports - fee };
  }

  async quoteUnstake(lstAmount: number) {
    const config = await this.getConfig();
    const fee = Math.floor(lstAmount * config.fee_bps_unstake / 10000);
    return { fee, net: lstAmount - fee };
  }

  async send(tx: anchor.web3.Transaction, signers: any[] = []) {
    const provider = this.program.provider as anchor.AnchorProvider;
    return provider.sendAndConfirm(tx, signers);
  }
}
