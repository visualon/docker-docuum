import { prepare as prepareImages, publish as publishImages, verify } from '../util/index.js';

/**
 * @typedef {object} Context
 * @property {{ version: string, gitHead: string }} nextRelease
 * @property {{ log: (msg: string) => void }} logger
 */

export function verifyConditions() {
  verify();
}

/**
 * @param {unknown} _config
 * @param {Context} context
 */
export function prepare(_config, { nextRelease, logger }) {
  logger.log(`Preparing version: ${nextRelease.version}`);
  prepareImages(nextRelease.gitHead);
}

/**
 * @param {unknown} _config
 * @param {Context} context
 */
export function publish(_config, { nextRelease, logger }) {
  logger.log(`Publishing version: ${nextRelease.version}`);
  publishImages(nextRelease.version, nextRelease.gitHead);
}
