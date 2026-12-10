import shell from 'shelljs';
import { image, opts, source, targets } from '../util/index.js';

const version = opts.release;

shell.echo(`Publishing version: ${version}`);

/** @param {string} cmd */
function exec(cmd) {
  const r = shell.exec(cmd);
  if (r.code) {
    shell.exit(1);
  }
}

// copy the tested images into the image repository, `docker manifest create` can't use another repository
for (const target of targets) {
  exec(`docker buildx imagetools create -t ${image}:${target} ${source(target, opts.sha)}`);
}

// `docker manifest create` keeps the windows `os.version`, so hosts pull the image matching their build
exec(`docker manifest create --amend ${image}:${version} ${targets.map((t) => `${image}:${t}`).join(' ')}`);
exec(`docker manifest inspect ${image}:${version}`);
exec(`docker manifest push --purge ${image}:${version}`);
