type Names = Readonly<Record<string, string>>;

export interface Package {
  readonly bin?: Names | string;
  readonly dependencies?: Names;
  readonly devDependencies?: Names;
  readonly name?: string;
  readonly scripts?: Names;
}

// A package.json and its folder (with a trailing slash, empty at the root).
export interface Located {
  readonly dir: string;
  readonly pkg: Package;
}

export interface Packages {
  readonly bins: ReadonlySet<string>;
  readonly packages: readonly Package[];
}
