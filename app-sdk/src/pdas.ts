import { PublicKey } from '@solana/web3.js';
import { Idl } from '@coral-xyz/anchor';

export function deriveConfigPda(programId: PublicKey) {
  return PublicKey.findProgramAddressSync([Buffer.from('config')], programId);
}

export function deriveVaultPda(programId: PublicKey) {
  return PublicKey.findProgramAddressSync([Buffer.from('vault')], programId);
}

export function deriveFeeVaultPda(programId: PublicKey) {
  return PublicKey.findProgramAddressSync([Buffer.from('fee_vault')], programId);
}

export function deriveLstMintPda(programId: PublicKey) {
  return PublicKey.findProgramAddressSync([Buffer.from('lst_mint')], programId);
}

export function deriveMintAuthPda(programId: PublicKey) {
  return PublicKey.findProgramAddressSync([Buffer.from('mint_auth')], programId);
}

export function derivePositionPda(owner: PublicKey, programId: PublicKey) {
  return PublicKey.findProgramAddressSync([Buffer.from('position'), owner.toBuffer()], programId);
}
