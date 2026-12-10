import { setTimeout } from 'node:timers/promises';
import { execa } from 'execa';

/** @typedef {import('semantic-release').PrepareContext} PrepareContext */
/** @typedef {import('semantic-release').PublishContext} PublishContext */

/** Image targets of `docker-bake.hcl`, published as one manifest list. */
const targets = ['linux', 'windows-2022', 'windows-2025'];

/** Attempts of a registry request, transient registry errors pass on a retry. */
const registryAttempts = 3;

/** Delay between registry attempts in milliseconds. */
const registryDelay = 10_000;

/**
 * Creates an error without stack trace, semantic-release logs plain errors
 * with their whole stack and the command output is already in the log.
 * @param {string} message
 */
function releaseError(message) {
  const err = new Error(message);
  err.stack = `${err.name}: ${err.message}`;
  return err;
}

/**
 * Reads a required environment variable.
 * @param {string} name
 */
function env(name) {
  const value = process.env[name];
  if (!value) {
    throw releaseError(`Missing environment variable ${name}`);
  }
  return value;
}

/**
 * Runs `docker` and throws when it fails, its output goes straight to the log.
 * @param {string[]} args
 */
async function docker(...args) {
  const result = await execa('docker', args, {
    reject: false,
    stdio: 'inherit',
  });
  if (result.failed) {
    throw releaseError(result.shortMessage ?? `docker ${args.join(' ')} failed`);
  }
}

/**
 * Runs `fn` until it doesn't throw, at most `registryAttempts` times, and
 * throws the last error.
 * @param {PrepareContext['logger']} logger
 * @param {string} what
 * @param {() => Promise<void>} fn
 */
async function withRetries(logger, what, fn) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await fn();
    } catch (err) {
      if (attempt >= registryAttempts) {
        throw err;
      }
      logger.log(`${what} failed, retrying in ${registryDelay / 1000}s`);
      await setTimeout(registryDelay);
    }
  }
}

/**
 * The tested image of a target, as the build job pushed it for the commit.
 * @param {string} target
 * @param {string} sha
 */
function source(target, sha) {
  return `${env('CACHE_IMAGE')}-${target}-${sha}`;
}

/**
 * Checks that the tested images of the release commit exist.
 * @param {unknown} _config
 * @param {PrepareContext} context
 */
export async function prepare(_config, context) {
  const { branch, logger, nextRelease } = context;
  logger.log(`Preparing version: ${nextRelease.version} (${nextRelease.gitHead}, ${branch.channel || ''})`);
  env('IMAGE');

  for (const target of targets) {
    const image = source(target, nextRelease.gitHead);
    await withRetries(logger, `Checking ${image}`, () => docker('buildx', 'imagetools', 'inspect', image));
  }
}

/**
 * Publishes the tested images as the release version and as `latest`, or the
 * channel of a maintenance branch. It runs before the GitHub release, so a
 * failed push leaves no release without images. It only writes manifests of
 * images in the registry already, so a retry is safe.
 * @param {unknown} _config
 * @param {PublishContext} context
 */
export async function publish(_config, context) {
  const { branch, logger, nextRelease } = context;
  logger.log(`Publishing version: ${nextRelease.version} (${nextRelease.gitHead}, ${branch.channel || ''})`);
  const image = env('IMAGE');
  const channel = branch.channel ? branch.channel.replace('maint/', '') : 'latest';

  // `docker manifest create` can't use images of another repository
  const images = targets.map((target) => `${image}:${nextRelease.version}-${target}`);
  for (const [i, target] of targets.entries()) {
    await withRetries(logger, `Copying ${images[i]}`, () => docker('buildx', 'imagetools', 'create', '--tag', images[i], source(target, nextRelease.gitHead)));
  }

  // `docker manifest create` keeps the windows `os.version`, so hosts pull the
  // image matching their build
  for (const tag of [`${image}:${nextRelease.version}`, `${image}:${channel}`]) {
    logger.log(`Publishing ${tag}`);
    await docker('manifest', 'create', '--amend', tag, ...images);
    await docker('manifest', 'inspect', tag);
    await withRetries(logger, `Pushing ${tag}`, () => docker('manifest', 'push', '--purge', tag));
  }
}
