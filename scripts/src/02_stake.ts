import * as anchor from '@coral-xyz/anchor';
import { Connection, Keypair, PublicKey, LAMPORTS_PER_SOL } from '@solana/web3.js';
import fs from 'fs';

(async ()=>{
  const provider = anchor.AnchorProvider.local();
  anchor.setProvider(provider);
  const programId = JSON.parse(fs.readFileSync('target/deploy/velys-keypair.json','utf8'));
  const kp = Keypair.fromSecretKey(Uint8Array.from(programId));
  const idl = JSON.parse(fs.readFileSync('target/idl/velys.json','utf8'));
  const program = new anchor.Program(idl, kp.publicKey, provider);

  const user = Keypair.generate();
  await provider.connection.requestAirdrop(user.publicKey, LAMPORTS_PER_SOL);

  const amount = 1_000_000_000;
  // create user ata
  const ata = await anchor.utils.token.associatedAddress({mint: anchor.web3.PublicKey.findProgramAddressSync([Buffer.from('lst_mint')], kp.publicKey)[0], owner: user.publicKey});

  const tx = await program.rpc.stake(new anchor.BN(amount), {
    accounts: {
      user: user.publicKey,
      config: anchor.web3.PublicKey.findProgramAddressSync([Buffer.from('config')], kp.publicKey)[0],
      vault: anchor.web3.PublicKey.findProgramAddressSync([Buffer.from('vault')], kp.publicKey)[0],
      feeVault: anchor.web3.PublicKey.findProgramAddressSync([Buffer.from('fee_vault')], kp.publicKey)[0],
      lstMint: anchor.web3.PublicKey.findProgramAddressSync([Buffer.from('lst_mint')], kp.publicKey)[0],
      mintAuth: anchor.web3.PublicKey.findProgramAddressSync([Buffer.from('mint_auth')], kp.publicKey)[0],
      userAta: ata,
      position: anchor.web3.PublicKey.findProgramAddressSync([Buffer.from('position'), user.publicKey.toBuffer()], kp.publicKey)[0],
      systemProgram: anchor.web3.SystemProgram.programId,
      tokenProgram: anchor_spl.token.TOKEN_PROGRAM_ID,
      rent: anchor.web3.SYSVAR_RENT_PUBKEY
    },
    signers: [user]
  });
  console.log('Stake tx', tx);
})();
