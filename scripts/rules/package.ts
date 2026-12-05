import { gitPaths } from './paths.ts';
import type { Located, Package, Packages } from './types.ts';

const isPackage = (value: unknown): value is Package => typeof value === 'object' && value !== null;

const readPackage = async (path: string): Promise<Package> => {
  const pkg: unknown = await Bun.file(path).json();
  if (!isPackage(pkg)) {
    throw new TypeError(`${path}: not a package.json`);
  }
  return pkg;
};

const binsOf = (pkg: Package): readonly string[] => {
  if (typeof pkg.bin === 'string') {
    // A string bin is named after the package without its scope: `@scope/tool` -> `tool`.
    return [pkg.name?.split('/').at(-1) ?? ''];
  }
  return Object.keys(pkg.bin ?? {});
};

// A dependency is installed next to its package.json or hoisted to the root.
const readDependency = async (dir: string, dep: string): Promise<Package> => {
  const local = `${dir}node_modules/${dep}/package.json`;
  if (await Bun.file(local).exists()) {
    return readPackage(local);
  }
  return readPackage(`node_modules/${dep}/package.json`);
};

/**
 * Reads every tracked package.json at any depth, so new packages need no edits.
 * @returns The packages and the bins their direct dependencies provide.
 */
export const readPackages = async (): Promise<Packages> => {
  const paths = await gitPaths(':(glob)**/package.json');
  const read = await Promise.all(
    paths.map(async path => ({
      dir: path.replace(/package\.json$/u, ''),
      pkg: await readPackage(path),
    })),
  );
  const depPackages = await Promise.all(
    read.flatMap(({ dir, pkg }: Located) =>
      Object.keys({ ...pkg.dependencies, ...pkg.devDependencies }).map(dep =>
        readDependency(dir, dep),
      ),
    ),
  );
  return {
    bins: new Set(depPackages.flatMap(pkg => binsOf(pkg))),
    packages: read.map(({ pkg }: Located) => pkg),
  };
};
