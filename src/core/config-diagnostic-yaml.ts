import { Alias, isAlias, isMap, isPair, isScalar, isSeq, Pair, Scalar, visit, YAMLMap, YAMLSeq, type Document, type Node } from 'yaml';

const MERGE_TAG = 'tag:yaml.org,2002:merge';
const SET_TAG = 'tag:yaml.org,2002:set';
const BINARY_TAG = 'tag:yaml.org,2002:binary';
const MAX_CONVERSIONS = 512;
const MAX_MISSING_BINDINGS = 12;
const unknownValue = Symbol('damaged configuration value');

/** Read-only, field-specific evidence from a damaged config, not a repaired runtime config. */
export function hasDeterminateConfigValue(document: Document, field: string, expected: string): boolean {
  const probe = document.clone();
  const root = probe.contents;
  if (!isMap(root) || root.tag === SET_TAG) return false;
  probe.options.logLevel = 'silent';
  const mergeEnabled = probe.schema.tags.some(tag => tag.tag === MERGE_TAG && tag.default);
  const rejected = new Set(probe.errors.filter(error => error.code === 'DUPLICATE_KEY').map(error => error.pos[0]));
  const isMerge = (key: unknown) => isScalar(key) && (key.addToJSMap ||
    mergeEnabled && key.value === '<<' && (!key.type || key.type === Scalar.PLAIN));
  const seq = (...items: Node[]) => {
    const node = new YAMLSeq(probe.schema);
    node.items = items;
    return node;
  };
  const mapWith = (key?: Node) => {
    const map = new YAMLMap(probe.schema);
    if (key) map.items.push(new Pair(key, new Scalar(unknownValue)));
    return map;
  };
  visit(probe, {
    Map(_index, map) {
      if (!rejected.size) return;
      const names = new Set(map.items.flatMap(({ key }) =>
        isScalar(key) && key.range && rejected.has(key.range[0]) ? [key.value] : []));
      for (const pair of map.items) {
        const key = pair.key;
        if ((isScalar(key) && names.has(key.value)) || (isAlias(key) && key.range && rejected.has(key.range[0]))) {
          pair.value = isMerge(key) ? mapWith(seq(new Scalar(field))) : new Scalar(unknownValue);
        }
      }
    },
  });

  // Mark unknown inputs at the point the reader consumes them. A sequence
  // may feed a merge through an alias, while an invalid source may be masked
  // by an earlier entry or a root explicit property.
  const occupied = new Set<string>();
  const byName = new Map<string, Node>();
  const targets = new WeakMap<Alias, Node>();
  visit(probe, {
    Node(_index, node) {
      if (isAlias(node)) {
        occupied.add(node.source);
        const target = byName.get(node.source);
        if (target) targets.set(node, target);
      } else if (node.anchor) {
        occupied.add(node.anchor);
        byName.set(node.anchor, node);
      }
    },
  });
  const freshName = (base: string) => {
    let name = base;
    while (occupied.has(name)) name += '_';
    occupied.add(name);
    return name;
  };
  const mergeInputs = new WeakSet<Alias>();
  function mergeInput(source: unknown): unknown {
    const target = isAlias(source) ? targets.get(source) : source;
    if (isMap(target)) return source;
    const missing = isAlias(source) && !target ? source : new Alias(freshName('xirangMalformedMerge'));
    mergeInputs.add(missing);
    return missing;
  }
  visit(probe, {
    Pair(_index, pair, parents) {
      if (!isMap(parents.at(-1)) || !isMerge(pair.key)) return;
      const value = isAlias(pair.value) ? targets.get(pair.value) : pair.value;
      if (!isSeq(value)) {
        pair.value = mergeInput(pair.value);
        return;
      }
      const sources = value.items.map(mergeInput);
      if (sources.some((source, index) => source !== value.items[index])) {
        const list = new YAMLSeq(probe.schema);
        list.items = sources;
        pair.value = list;
      }
    },
  });

  // A hole has one binding everywhere. Let yaml perform Map/Set writes, anchor
  // tracking and object coercion so repeated merge conversions keep their real identities.
  const seenAnchors = new Set<string>();
  const holes = new Map<string, { aliases: Alias[]; available: string[]; mergeSource: boolean; setMember: boolean }>();
  visit(probe, {
    Node(_index, node, parents) {
      if (!isAlias(node)) {
        if (node.anchor) { occupied.add(node.anchor); seenAnchors.add(node.anchor); }
        return;
      }
      occupied.add(node.source);
      if (seenAnchors.has(node.source)) return;
      let hole = holes.get(node.source);
      if (!hole) {
        if (holes.size === MAX_MISSING_BINDINGS) return visit.BREAK;
        hole = { aliases: [], available: [...seenAnchors], mergeSource: false, setMember: false };
        holes.set(node.source, hole);
      }
      hole.aliases.push(node);
      hole.mergeSource ||= mergeInputs.has(node);
      const parent = parents.at(-1);
      const container = parents.at(-2);
      if (isPair(parent) && parent.key === node && isMap(container) && container.tag === SET_TAG) {
        hole.setMember = true;
      }
    },
  });

  if (holes.size === MAX_MISSING_BINDINGS) return false;
  if (holes.size === 0) {
    try { return matches(probe.toJS()); } catch { return false; }
  }

  // For a single property, distinguish a miss, the string key, a distinct
  // object with the same spelling, and identity with an existing object.
  // Merge sources and Set members additionally have entry/tuple semantics.
  const definitions: Node[] = [];
  const representative = (node: Node) => {
    const name = freshName(`xirangConfigProbe${definitions.length}`);
    node.anchor = name;
    definitions.push(node);
    return name;
  };
  const binaryEnabled = probe.schema.tags.some(tag => tag.tag === BINARY_TAG);
  const bindings = [...holes.values()].map((hole, i) => {
    const options: Node[] = hole.mergeSource
      ? [mapWith(), mapWith(new Scalar(field)), mapWith(seq(new Scalar(field)))]
      : [new Scalar(`xirang-config-unknown-${i}`), new Scalar(field), seq(new Scalar(field))];
    if (binaryEnabled && !hole.mergeSource) options.push(new Scalar(Buffer.from(field)));
    if (hole.setMember && !hole.mergeSource) {
      options.push(seq(new Scalar(field), new Scalar(unknownValue)), seq(seq(new Scalar(field)), new Scalar(unknownValue)));
    }
    return { ...hole, names: options.map(representative) };
  });
  // Keep temporary definitions separate from candidate config properties.
  probe.contents = seq(seq(...definitions), root);

  let attempts = 0;
  let matched = false;
  function matches(value: unknown): boolean {
    return !!value && typeof value === 'object' && Object.hasOwn(value, field) &&
      (value as Record<string, unknown>)[field] === expected;
  }
  function agree(index: number): boolean {
    if (index === bindings.length) {
      if (++attempts > MAX_CONVERSIONS) return false;
      try {
        if (!matches(probe.toJS()[1])) return false;
        matched = true;
        return true;
      } catch (error) {
        // These bindings cannot participate in a valid YAML merge. Do not
        // turn an unrelated converter failure or resource limit into proof.
        return error instanceof Error && (error.message === 'Merge sources must be maps or map aliases' ||
          error.message === '.for is not iterable');
      }
    }
    const hole = bindings[index];
    const alternatives = new Set([...hole.names, ...bindings.slice(0, index).flatMap(binding => binding.names), ...hole.available]);
    for (const name of alternatives) {
      for (const alias of hole.aliases) alias.source = name;
      if (!agree(index + 1)) return false;
    }
    return true;
  }
  return agree(0) && matched;
}
