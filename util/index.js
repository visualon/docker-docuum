import { Command } from 'commander';

const program = new Command();
program.version('0.0.1').requiredOption('-r, --release <type>', 'Version to use').requiredOption('-s, --sha <type>', 'Sha to use').option('-d, --dry-run');

program.parse(process.argv);

const opts = program.opts();

const image = process.env.IMAGE;
const cache = process.env.CACHE_IMAGE;
const targets = ['linux', 'windows-2022', 'windows-2025'];

/**
 * The tested per-platform image of a commit, as pushed by `docker buildx bake`.
 * @param {string} target
 * @param {string} sha
 */
function source(target, sha) {
  return `${cache}-${target}-${sha}`;
}

export { opts, image, source, targets };
