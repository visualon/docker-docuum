import shell from 'shelljs';
import { image, opts, sources } from '../util/index.js';

const version = opts.release;

shell.echo(`Preparing version: ${version}`);

const r = shell.exec(`docker buildx imagetools create --dry-run -t ${image}:${version} ${sources(opts.sha)}`);
if (r.code) {
  shell.exit(1);
}
