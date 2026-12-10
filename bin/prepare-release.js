import shell from 'shelljs';
import { opts, source, targets } from '../util/index.js';

const version = opts.release;

shell.echo(`Preparing version: ${version}`);

// make sure the tested images of this commit exist
for (const target of targets) {
  const r = shell.exec(`docker buildx imagetools inspect ${source(target, opts.sha)}`);
  if (r.code) {
    shell.exit(1);
  }
}
