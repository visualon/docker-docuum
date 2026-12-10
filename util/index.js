import { Command } from 'commander';

const program = new Command();
program.version('0.0.1').requiredOption('-r, --release <type>', 'Version to use').requiredOption('-s, --sha <type>', 'Sha to use').option('-d, --dry-run');

program.parse(process.argv);

const opts = program.opts();

const image = process.env.IMAGE;
const cache = process.env.CACHE_IMAGE;
const targets = ['linux', 'windows-2022', 'windows-2025'];

/**
 * The tested per-platform images of a commit, as pushed by `docker buildx bake`.
 * @param {string} sha
 */
function sources(sha) {
  return targets.map((t) => `${cache}-${t}-${sha}`).join(' ');
}

export { opts, image, sources };
