import { Command } from 'commander';
import { prepare, verify } from '../util/index.js';

const { release, sha } = new Command()
  .requiredOption('-r, --release <version>', 'Version to use')
  .requiredOption('-s, --sha <sha>', 'Sha to use')
  .parse()
  .opts();

console.log(`Preparing version: ${release}`);
verify();
prepare(sha);
