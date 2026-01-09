import { PublicKey } from "@solana/web3.js";
import fs from 'fs';

const kp = JSON.parse(fs.readFileSync('target/deploy/velys-keypair.json', 'utf8'));
import { Keypair } from '@solana/web3.js';

export const RPC_URL = process.env.RPC_URL ?? 'http://127.0.0.1:8899';
export const ADMIN_KEYPAIR = process.env.ADMIN_KEYPAIR ?? 'tests/fixtures/admin.json';
export const USER_KEYPAIR = process.env.USER_KEYPAIR ?? 'tests/fixtures/user.json';
export const PROGRAM_ID = (() => {
  try { return new PublicKey(JSON.parse(fs.readFileSync('target/deploy/velys-keypair.json', 'utf8'))[0] ? Keypair.fromSecretKey(Uint8Array.from(JSON.parse(fs.readFileSync('target/deploy/velys-keypair.json', 'utf8')))).publicKey : null); } catch (e) { return null as unknown as PublicKey }
})();

export const AMOUNTS = {
  STAKE: 1_000_000_000,
  UNSTAKE: 500_000_000
};
