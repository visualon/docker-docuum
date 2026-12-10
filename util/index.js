import { execFileSync } from 'node:child_process';

const targets = ['linux', 'windows-2022', 'windows-2025'];

/** @param {string} name */
function env(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing environment variable ${name}`);
  }
  return value;
}

/** @param {string[]} args */
function docker(...args) {
  execFileSync('docker', args, { stdio: 'inherit' });
}

/**
 * The tested per-platform image of a commit, as pushed by `docker buildx bake`.
 * @param {string} target
 * @param {string} sha
 */
function source(target, sha) {
  return `${env('CACHE_IMAGE')}-${target}-${sha}`;
}

/** Makes sure the image names are configured. */
function verify() {
  env('IMAGE');
  env('CACHE_IMAGE');
}

/**
 * Makes sure the tested images of the commit exist.
 * @param {string} sha
 */
function prepare(sha) {
  for (const target of targets) {
    docker('buildx', 'imagetools', 'inspect', source(target, sha));
  }
}

/**
 * Publishes the tested images of the commit as `${IMAGE}:${version}`.
 * @param {string} version
 * @param {string} sha
 */
function publish(version, sha) {
  const image = env('IMAGE');

  // copy the tested images into the image repository, `docker manifest create` can't use another repository
  for (const target of targets) {
    docker('buildx', 'imagetools', 'create', '-t', `${image}:${target}`, source(target, sha));
  }

  // `docker manifest create` keeps the windows `os.version`, so hosts pull the image matching their build
  docker('manifest', 'create', '--amend', `${image}:${version}`, ...targets.map((t) => `${image}:${t}`));
  docker('manifest', 'inspect', `${image}:${version}`);
  docker('manifest', 'push', '--purge', `${image}:${version}`);
}

export { prepare, publish, verify };
