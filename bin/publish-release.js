import shell from 'shelljs';
import { image, opts, sources } from '../util/index.js';

const version = opts.release;

shell.echo(`Publishing version: ${version}`);

let r = shell.exec(`docker buildx imagetools create -t ${image}:${version} ${sources(opts.sha)}`);
if (r.code) {
  shell.exit(1);
}

r = shell.exec(`docker buildx imagetools inspect ${image}:${version}`);
if (r.code) {
  shell.exit(1);
}
