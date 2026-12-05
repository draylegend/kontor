// Oxlint JS plugin: `sort-keys` that replaces the built-in one (eslint/sort-keys, off in oxlint.config.ts).
// Keys ascend by code unit like the built-in default; in an object passed to a decorator call
// (`@Component({...})`) `selector` comes first, as it names what the metadata describes.
// Spreads and keys that are not static split the object into parts sorted on their own, like the
// built-in. JS plugins are alpha (not covered by semver, oxlint `index.d.ts`); the types the plugin
// API uses are not exported by oxlint, so the few fields read here are typed below.
// Fix: sorts a part by moving each member's whole text; skipped when anything but a comma sits
// between members (a comment would move to another key).

type Range = readonly [number, number];

interface Key {
  readonly name?: string;
  readonly type: string;
  readonly value?: unknown;
}

interface Member {
  readonly computed?: boolean;
  readonly key?: Key;
  readonly range: Range;
  readonly type: string;
}

interface ObjectNode {
  readonly parent?: { readonly parent?: { readonly type: string }; readonly type: string };
  readonly properties: readonly Member[];
}

interface Fix {
  readonly range: Range;
  readonly text: string;
}

interface Fixer {
  readonly replaceTextRange: (range: Range, text: string) => Fix;
}

interface Context {
  readonly report: (diagnostic: {
    readonly fix: ((fixer: Fixer) => Fix) | undefined;
    readonly message: string;
    readonly node: Member;
  }) => void;
  readonly sourceCode: { readonly text: string };
}

interface Named {
  readonly member: Member;
  readonly rank: string;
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

// Runs of members with static names; a member without one ends the run.
const partsOf = (members: readonly Member[], decorator: boolean): readonly (readonly Named[])[] => {
  const parts: Named[][] = [[]];
  for (const member of members) {
    const name = keyName(member);
    if (name === '') {
      parts.push([]);
    } else {
      parts.at(-1)?.push({ member, rank: rankOf(name, decorator) });
    }
  }
  return parts;
};

// The part rewritten in sorted order, or '' when a separator holds more than a comma.
const sortedText = (part: readonly Named[], text: string): string => {
  const separators = part
    .slice(1)
    .map((item, index) => text.slice(part[index]?.member.range[1], item.member.range[0]));
  if (separators.some(separator => separator.trim() !== ',')) {
    return '';
  }
  // Code unit order, the same `<` the check uses (localeCompare would follow a locale).
  const sorted = part.toSorted(
    (left, right) => Number(left.rank > right.rank) - Number(left.rank < right.rank),
  );
  return sorted
    .map((item, index) => `${text.slice(...item.member.range)}${separators[index] ?? ''}`)
    .join('');
};

// Every report of a part carries the same fix (it sorts the whole part); oxlint applies one
// and skips the overlapping rest.
const fixOf = (part: readonly Named[], source: string): ((fixer: Fixer) => Fix) | undefined => {
  const text = sortedText(part, source);
  const first = part[0]?.member.range[0];
  const last = part.at(-1)?.member.range[1];
  if (text === '' || first === undefined || last === undefined) {
    return undefined;
  }
  return fixer => fixer.replaceTextRange([first, last], text);
};

const checkPart = (context: Context, part: readonly Named[], decorator: boolean): void => {
  const fix = fixOf(part, context.sourceCode.text);
  for (const [index, item] of part.entries()) {
    const previous = part[index - 1];
    if (previous !== undefined && item.rank < previous.rank) {
      const message = messageOf(item.rank.slice(1), previous.rank.slice(1), decorator);
      context.report({ fix, message, node: item.member });
    }
  }
};

const rule = {
  create: (context: Context) => ({
    ObjectExpression: (node: ObjectNode) => {
      const decorator = isDecoratorArgument(node);
      for (const part of partsOf(node.properties, decorator)) {
        checkPart(context, part, decorator);
      }
    },
  }),
  meta: { fixable: 'code', type: 'suggestion' },
};

const plugin = { meta: { name: 'local' }, rules: { 'sort-keys': rule } };

export default plugin;
