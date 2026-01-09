import { Connection, Keypair, PublicKey, sendAndConfirmTransaction, SystemProgram, Transaction, LAMPORTS_PER_SOL } from '@solana/web3.js';
import fs from 'fs';
import * as anchor from '@coral-xyz/anchor';
import { PROGRAM_ID as LOCAL_PROGRAM_ID } from '../../programs/velys/src/lib';

(async ()=>{
  const KEYPAIR_PATH = process.env.PROGRAM_KEY?.toString() ?? 'target/deploy/velys-keypair.json';
  const keyArray = JSON.parse(fs.readFileSync(KEYPAIR_PATH, 'utf8'));
  const kp = Keypair.fromSecretKey(Uint8Array.from(keyArray));
  console.log('Using program id:', kp.publicKey.toBase58());

  const connection = new Connection(process.env.RPC_URL ?? 'http://127.0.0.1:8899', 'confirmed');
  const wallet = anchor.AnchorProvider.local().wallet as anchor.Wallet;
  const provider = new anchor.AnchorProvider(connection, wallet, anchor.AnchorProvider.defaultOptions());
  anchor.setProvider(provider);

  const idl = JSON.parse(fs.readFileSync('target/idl/velys.json', 'utf8'));
  const program = new anchor.Program(idl, kp.publicKey, provider);

  const admin = Keypair.generate();
  const airdrop = await connection.requestAirdrop(admin.publicKey, LAMPORTS_PER_SOL * 10);
  await connection.confirmTransaction(airdrop);

  console.log('Admin funded:', admin.publicKey.toBase58());

  // Basic parameter values
  const params = {
    fee_bps_stake: 50,
    fee_bps_unstake: 50,
    min_stake_lamports: 1_000_000,
    min_unstake_lamports: 1_000_000
  };

  // Call initialize via RPC if the program has an initialize instruction
  try {
    const tx = await program.rpc.initialize(params.fee_bps_stake, params.fee_bps_unstake, new anchor.BN(params.min_stake_lamports), new anchor.BN(params.min_unstake_lamports), {
      accounts: {
        admin: admin.publicKey,
        config: anchor.web3.PublicKey.findProgramAddressSync([Buffer.from('config')], kp.publicKey)[0],
        vault: anchor.web3.PublicKey.findProgramAddressSync([Buffer.from('vault')], kp.publicKey)[0],
        feeVault: anchor.web3.PublicKey.findProgramAddressSync([Buffer.from('fee_vault')], kp.publicKey)[0],
        lstMint: anchor.web3.PublicKey.findProgramAddressSync([Buffer.from('lst_mint')], kp.publicKey)[0],
        mintAuth: anchor.web3.PublicKey.findProgramAddressSync([Buffer.from('mint_auth')], kp.publicKey)[0],
        systemProgram: anchor.web3.SystemProgram.programId,
        rent: anchor.web3.SYSVAR_RENT_PUBKEY,
        tokenProgram: anchor_spl.token.TOKEN_PROGRAM_ID
      },
      signers: [admin]
    });
    console.log('Initialize tx', tx);
  } catch (e) {
    console.error('Initialize failed', e);
  }
})();
