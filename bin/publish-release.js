import { Command } from 'commander';
import { publish, verify } from '../util/index.js';

const { release, sha } = new Command()
  .requiredOption('-r, --release <version>', 'Version to use')
  .requiredOption('-s, --sha <sha>', 'Sha to use')
  .parse()
  .opts();

console.log(`Publishing version: ${release}`);
verify();
publish(release, sha);
