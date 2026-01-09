import * as anchor from '@coral-xyz/anchor';
import { Keypair, PublicKey } from '@solana/web3.js';
import { createAssociatedTokenAccountInstruction } from '@solana/spl-token';

export async function createAtaIfMissing(provider: anchor.AnchorProvider, payer: Keypair | anchor.Wallet, mint: PublicKey, owner: PublicKey) {
  const ata = await anchor.utils.token.associatedAddress({ mint, owner });
  const acc = await provider.connection.getAccountInfo(ata).catch(()=>null);
  if (!acc) {
    const tx = new anchor.web3.Transaction();
    tx.add(createAssociatedTokenAccountInstruction((payer as any).publicKey ?? (payer as Keypair).publicKey, ata, owner, mint));
    await provider.sendAndConfirm(tx, [payer as Keypair]);
  }
  return ata;
}
