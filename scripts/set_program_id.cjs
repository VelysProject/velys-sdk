const fs = require('fs');
const path = require('path');
const { Keypair, PublicKey } = require('@solana/web3.js');

if (process.argv.length < 3) {
  console.error('Usage: node set_program_id.cjs <keypair.json>');
  process.exit(1);
}
const kpPath = process.argv[2];
const kp = JSON.parse(fs.readFileSync(kpPath, 'utf8'));
const pubkey = Keypair.fromSecretKey(Uint8Array.from(kp)).publicKey.toBase58();
console.log('Program Pubkey:', pubkey);

// Update Anchor.toml
const anchorTomlPath = path.join(__dirname, '..', 'Anchor.toml');
let anchorToml = fs.readFileSync(anchorTomlPath, 'utf8');
anchorToml = anchorToml.replace(/velys = \".*\"/, `velys = \"${pubkey}\"`);
fs.writeFileSync(anchorTomlPath, anchorToml);

// Update lib.rs declare_id!
const libPath = path.join(__dirname, '..', 'programs', 'velys', 'src', 'lib.rs');
let lib = fs.readFileSync(libPath, 'utf8');
lib = lib.replace(/declare_id!\(\".*\"\);/, `declare_id!(\"${pubkey}\");`);
fs.writeFileSync(libPath, lib);

console.log('Updated Anchor.toml and lib.rs');
