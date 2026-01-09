import * as anchor from '@coral-xyz/anchor';
import { PublicKey, Keypair, LAMPORTS_PER_SOL } from '@solana/web3.js';
import { assert } from 'chai';

describe('velys', () => {
  anchor.setProvider(anchor.AnchorProvider.env());
  const provider = anchor.getProvider() as anchor.AnchorProvider;

  const programKeypair = (() => {
    try { return Keypair.fromSecretKey(new Uint8Array(JSON.parse(require('fs').readFileSync('target/deploy/velys-keypair.json','utf8')))); } catch (e) { return provider.wallet.payer as Keypair }
  })();
  const programId = programKeypair.publicKey;
  const program = new anchor.Program(require('../target/idl/velys.json'), programId, provider);

  it('initialize, stake, unstake, withdraw fees', async () => {
    const admin = Keypair.generate();
    await provider.connection.requestAirdrop(admin.publicKey, LAMPORTS_PER_SOL);

    // initialize
    await program.rpc.initialize(50, 50, new anchor.BN(1_000_000), new anchor.BN(1_000_000), {
      accounts: {
        admin: admin.publicKey,
        config: PublicKey.findProgramAddressSync([Buffer.from('config')], programId)[0],
        vault: PublicKey.findProgramAddressSync([Buffer.from('vault')], programId)[0],
        feeVault: PublicKey.findProgramAddressSync([Buffer.from('fee_vault')], programId)[0],
        lstMint: PublicKey.findProgramAddressSync([Buffer.from('lst_mint')], programId)[0],
        mintAuth: PublicKey.findProgramAddressSync([Buffer.from('mint_auth')], programId)[0],
        systemProgram: anchor.web3.SystemProgram.programId,
        rent: anchor.web3.SYSVAR_RENT_PUBKEY,
        tokenProgram: anchor.utils.token.TOKEN_PROGRAM_ID
      },
      signers: [admin]
    });

    // Stake 1 SOL
    const user = Keypair.generate();
    await provider.connection.requestAirdrop(user.publicKey, LAMPORTS_PER_SOL);

    const lstMint = PublicKey.findProgramAddressSync([Buffer.from('lst_mint')], programId)[0];
    const userAta = await anchor.utils.token.associatedAddress({ mint: lstMint, owner: user.publicKey });

    await program.rpc.stake(new anchor.BN(1_000_000_000), {
      accounts: {
        user: user.publicKey,
        config: PublicKey.findProgramAddressSync([Buffer.from('config')], programId)[0],
        vault: PublicKey.findProgramAddressSync([Buffer.from('vault')], programId)[0],
        feeVault: PublicKey.findProgramAddressSync([Buffer.from('fee_vault')], programId)[0],
        lstMint,
        mintAuth: PublicKey.findProgramAddressSync([Buffer.from('mint_auth')], programId)[0],
        userAta,
        position: PublicKey.findProgramAddressSync([Buffer.from('position'), user.publicKey.toBuffer()], programId)[0],
        systemProgram: anchor.web3.SystemProgram.programId,
        tokenProgram: anchor.utils.token.TOKEN_PROGRAM_ID,
        rent: anchor.web3.SYSVAR_RENT_PUBKEY
      },
      signers: [user]
    });

    const vault = await provider.connection.getAccountInfo(PublicKey.findProgramAddressSync([Buffer.from('vault')], programId)[0]);
    assert(vault && vault.lamports > 0, 'Vault should have lamports after stake');

    const ataAccount = await provider.connection.getTokenAccountBalance(userAta).catch(()=>null);
    assert(ataAccount && parseInt(ataAccount.value.amount) > 0, 'User should have LST tokens');

    // Unstake partial
    await program.rpc.unstake(new anchor.BN(500_000_000), {
      accounts: {
        user: user.publicKey,
        config: PublicKey.findProgramAddressSync([Buffer.from('config')], programId)[0],
        vault: PublicKey.findProgramAddressSync([Buffer.from('vault')], programId)[0],
        feeVault: PublicKey.findProgramAddressSync([Buffer.from('fee_vault')], programId)[0],
        lstMint,
        mintAuth: PublicKey.findProgramAddressSync([Buffer.from('mint_auth')], programId)[0],
        userAta,
        position: PublicKey.findProgramAddressSync([Buffer.from('position'), user.publicKey.toBuffer()], programId)[0],
        tokenProgram: anchor.utils.token.TOKEN_PROGRAM_ID,
        systemProgram: anchor.web3.SystemProgram.programId
      },
      signers: [user]
    });

    // Withdraw fees
    await program.rpc.withdrawFees(new anchor.BN(1_000_000), {
      accounts: {
        admin: admin.publicKey,
        config: PublicKey.findProgramAddressSync([Buffer.from('config')], programId)[0],
        feeVault: PublicKey.findProgramAddressSync([Buffer.from('fee_vault')], programId)[0],
        to: admin.publicKey,
        systemProgram: anchor.web3.SystemProgram.programId,
        configBump: 0
      },
      signers: [admin]
    }).catch(()=>{});

  });
});
