type Names = Readonly<Record<string, string>>;

interface Package {
  readonly bin?: Names | string;
  readonly dependencies?: Names;
  readonly devDependencies?: Names;
  readonly name?: string;
  readonly scripts?: Names;
}

// A package.json and its folder (with a trailing slash, empty at the root).
interface Located {
  readonly dir: string;
  readonly pkg: Package;
}

interface Packages {
  readonly bins: ReadonlySet<string>;
  readonly packages: readonly Package[];
}

export type { Located, Package, Packages };
