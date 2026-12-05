// Oxlint JS plugin: `sort-keys` that replaces the built-in one (eslint/sort-keys, off in oxlint.config.ts).
// Keys ascend by code unit like the built-in default; in an object passed to a decorator call
// (`@Component({...})`) `selector` comes first, as it names what the metadata describes.
// Spreads and keys that are not static split the object into parts sorted on their own, like the
// built-in. JS plugins are alpha (not covered by semver, oxlint `index.d.ts`); the types the plugin
// API uses are not exported by oxlint, so the few fields read here are typed below.

interface Key {
  readonly name?: string;
  readonly type: string;
  readonly value?: unknown;
}

interface Member {
  readonly computed?: boolean;
  readonly key?: Key;
  readonly type: string;
}

interface ObjectNode {
  readonly parent?: { readonly parent?: { readonly type: string }; readonly type: string };
  readonly properties: readonly Member[];
}

interface Context {
  readonly report: (diagnostic: { readonly message: string; readonly node: Member }) => void;
}

const FIRST_IN_DECORATOR = 'selector';

// Static name of a key, or '' when it has none (spread, computed expression); an empty key `''`
// counts as none too, so it splits the object like a spread.
const keyName = (member: Member): string => {
  const { key } = member;
  if (member.type !== 'Property' || key === undefined) {
    return '';
  }
  if (key.type === 'Identifier' && member.computed !== true) {
    return key.name ?? '';
  }
  if (key.type === 'Literal' && (typeof key.value === 'string' || typeof key.value === 'number')) {
    return String(key.value);
  }
  return '';
};

const isDecoratorArgument = (node: ObjectNode): boolean =>
  node.parent?.type === 'CallExpression' && node.parent.parent?.type === 'Decorator';

// Sort key: in decorator metadata `selector` before all others, then by code unit.
const rankOf = (name: string, decorator: boolean): string => {
  if (decorator && name === FIRST_IN_DECORATOR) {
    return `0${name}`;
  }
  return `1${name}`;
};

const messageOf = (name: string, previous: string, decorator: boolean): string => {
  const order = `\`${name}\` before \`${previous}\``;
  if (decorator) {
    return `Object keys should be sorted (\`${FIRST_IN_DECORATOR}\` first in decorator metadata): ${order}`;
  }
  return `Object keys should be sorted: ${order}`;
};

const rule = {
  create: (context: Context) => ({
    ObjectExpression: (node: ObjectNode) => {
      const decorator = isDecoratorArgument(node);
      let previous = '';
      for (const member of node.properties) {
        const name = keyName(member);
        if (
          name !== '' &&
          previous !== '' &&
          rankOf(name, decorator) < rankOf(previous, decorator)
        ) {
          context.report({ message: messageOf(name, previous, decorator), node: member });
        }
        previous = name;
      }
    },
  }),
  meta: { type: 'suggestion' },
};

const plugin = { meta: { name: 'local' }, rules: { 'sort-keys': rule } };

export default plugin;
