import * as anchor from '@coral-xyz/anchor';
import { Keypair } from '@solana/web3.js';
import fs from 'fs';

(async ()=>{
  const provider = anchor.AnchorProvider.local();
  anchor.setProvider(provider);
  const programId = JSON.parse(fs.readFileSync('target/deploy/velys-keypair.json','utf8'));
  const kp = Keypair.fromSecretKey(Uint8Array.from(programId));
  const idl = JSON.parse(fs.readFileSync('target/idl/velys.json','utf8'));
  const program = new anchor.Program(idl, kp.publicKey, provider);

  const user = Keypair.generate();
  await provider.connection.requestAirdrop(user.publicKey, 1_000_000_000);

  const lstAmount = 500_000_000;
  const tx = await program.rpc.unstake(new anchor.BN(lstAmount), {
    accounts: {
      user: user.publicKey,
      config: anchor.web3.PublicKey.findProgramAddressSync([Buffer.from('config')], kp.publicKey)[0],
      vault: anchor.web3.PublicKey.findProgramAddressSync([Buffer.from('vault')], kp.publicKey)[0],
      feeVault: anchor.web3.PublicKey.findProgramAddressSync([Buffer.from('fee_vault')], kp.publicKey)[0],
      lstMint: anchor.web3.PublicKey.findProgramAddressSync([Buffer.from('lst_mint')], kp.publicKey)[0],
      mintAuth: anchor.web3.PublicKey.findProgramAddressSync([Buffer.from('mint_auth')], kp.publicKey)[0],
      userAta: await anchor.utils.token.associatedAddress({mint: anchor.web3.PublicKey.findProgramAddressSync([Buffer.from('lst_mint')], kp.publicKey)[0], owner: user.publicKey}),
      position: anchor.web3.PublicKey.findProgramAddressSync([Buffer.from('position'), user.publicKey.toBuffer()], kp.publicKey)[0],
      systemProgram: anchor.web3.SystemProgram.programId,
      tokenProgram: anchor_spl.token.TOKEN_PROGRAM_ID
    },
    signers: [user]
  });
  console.log('Unstake tx', tx);
})();
