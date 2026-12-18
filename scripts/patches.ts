/**
 * Fails when a patch in patchedDependencies is for a version package.json no longer pins. Bun only
 * warns and installs the package unpatched, so an update would silently drop the patch's fix, or
 * keep a patch the new version no longer needs. Goes with the last patch.
 */
import { dependencies, devDependencies, patchedDependencies } from '../package.json';

const pinned = new Map(Object.entries({ ...dependencies, ...devDependencies }));
// A key is `<name>@<version>`; a scoped name starts with `@` too, so split at the last one.
const stale = Object.keys(patchedDependencies).filter(key => {
  const at = key.lastIndexOf('@');
  return pinned.get(key.slice(0, at)) !== key.slice(at + 1);
});
if (stale.length > 0) {
  throw new Error(
    `patches for versions package.json no longer pins; drop them if the new version has the fix, else redo them with bun patch:\n${stale.join('\n')}`,
  );
}
