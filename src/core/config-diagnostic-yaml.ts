import { Alias, isAlias, isMap, isNode, isPair, isScalar, isSeq, Pair, Scalar, visit, YAMLMap, YAMLSeq, type Document, type Node } from 'yaml';
import { explicitYamlScalarKey } from './config-yaml-key.js';

const MERGE_TAG = 'tag:yaml.org,2002:merge';
const SET_TAG = 'tag:yaml.org,2002:set';
const BINARY_TAG = 'tag:yaml.org,2002:binary';
const MAX_CONVERSIONS = 512;
const MAX_MISSING_BINDINGS = 12;
// Still distinguishable by identity if a shared binding uses it as a value,
// and coercible when another role includes it in a collection key.
const unknownValue = Object.freeze({ toString: () => 'xirang-damaged-config-value' });
type BindingEvidence = 'legacy' | 'different' | 'undetermined' | 'incompatible';

/** Keep whole values consumed by the field, and side uses that constrain shared bindings. */
function retainFieldDependencies(root: YAMLMap, field: string, isMerge: (key: unknown) => boolean): void {
  type Read = { alias: Alias; owner: number | undefined; anchorCount: number; passive: boolean };
  const anchors = new Map<string, number>();
  const anchorOwners: number[] = [];
  function reads(node: unknown, owner: number): Read[] {
    const result: Read[] = [];
    if (!isNode(node)) return result;
    visit(node, {
      Node(_index, child, parents) {
        if (isAlias(child)) {
          // A value in an ordinary sequence does not constrain a binding.
          // A tagged collection, Map key, or merge input can do so.
          const passive = parents.every(parent => isSeq(parent) && !parent.tag);
          result.push({ alias: child, owner: anchors.get(child.source), anchorCount: anchorOwners.length, passive });
        } else if (child.anchor) {
          anchors.set(child.anchor, owner);
          anchorOwners.push(owner);
        }
      },
    });
    return result;
  }

  const entries = root.items.map((pair, index) => {
    const key = pair.key;
    const keyReads = reads(key, -1); // Root keys are always kept.
    const valueReads = reads(pair.value, index);
    const mayWriteField = !isScalar(key) || isMerge(key) || explicitYamlScalarKey(key, key) === field;
    return { pair, keyReads, valueReads, mayWriteField };
  });
  const kept = new Set<number>();
  const constrained = new Set<number>();
  const sideUses = new Map<string, Set<number>>();
  const queue: Read[] = [];
  let visitedAnchors = 0;
  function keep(owner: number) {
    if (owner < 0 || kept.has(owner)) return;
    kept.add(owner);
    for (const read of entries[owner].valueReads) queue.push(read);
  }
  for (const [index, entry] of entries.entries()) {
    for (const read of entry.keyReads) queue.push(read);
    if (entry.mayWriteField) keep(index);
    else for (const read of entry.valueReads) {
      if (read.passive || read.owner !== undefined) continue;
      const uses = sideUses.get(read.alias.source) ?? new Set<number>();
      uses.add(index);
      sideUses.set(read.alias.source, uses);
    }
  }
  // Follow known aliases, reachable alternatives for missing aliases, and
  // their shared uses in branches outside the property's direct data flow.
  for (let cursor = 0; cursor < queue.length; cursor++) {
    const read = queue[cursor];
    if (read.owner !== undefined) { keep(read.owner); continue; }
    while (visitedAnchors < read.anchorCount) keep(anchorOwners[visitedAnchors++]);
    for (const index of sideUses.get(read.alias.source) ?? []) {
      if (kept.has(index) || constrained.has(index)) continue;
      constrained.add(index);
      for (const sideRead of entries[index].valueReads) if (!sideRead.passive) queue.push(sideRead);
    }
    sideUses.delete(read.alias.source);
  }

  const omitted = new Set<Alias>();
  for (const [index, { pair, valueReads }] of entries.entries()) {
    if (kept.has(index)) continue;
    if (!constrained.has(index)) pair.value = null;
    else for (const read of valueReads) if (read.passive) omitted.add(read.alias);
  }
  if (omitted.size) visit(root, { Alias: (_index, alias) => omitted.has(alias) ? visit.REMOVE : undefined });
}

/** Read-only, field-specific evidence from a damaged config, not a repaired runtime config. */
export function hasDeterminateConfigValue(document: Document, field: string, expected: string): boolean {
  const probe = document.clone();
  const root = probe.contents;
  if (!isMap(root) || root.tag === SET_TAG) return false;
  probe.options.logLevel = 'silent';
  const mergeEnabled = probe.schema.tags.some(tag => tag.tag === MERGE_TAG && tag.default);
  const rejected = new Set(probe.errors.filter(error => error.code === 'DUPLICATE_KEY').map(error => error.pos[0]));
  const isMerge = (key: unknown) => isScalar(key) && (!!key.addToJSMap ||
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

  // A last explicit scalar write masks all earlier writes and every merge
  // into the root object, but not a later key whose spelling is unresolved.
  for (let index = root.items.length - 1; index >= 0; index--) {
    const { key, value } = root.items[index];
    if (isMerge(key)) continue;
    if (!isScalar(key)) break;
    if (explicitYamlScalarKey(key, key) !== field) continue;
    if (isScalar(value) && value.value !== unknownValue) return value.value === expected;
    break;
  }
  retainFieldDependencies(root, field, isMerge);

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
  const directSources = new WeakSet<Alias>();
  const listMembers = new WeakSet<Alias>();
  function mergeInput(source: unknown, uses: WeakSet<Alias>): unknown {
    const target = isAlias(source) ? targets.get(source) : source;
    if (isMap(target)) return source;
    const missing = isAlias(source) && !target ? source : new Alias(freshName('xirangMalformedMerge'));
    uses.add(missing);
    return missing;
  }
  visit(probe, {
    Pair(_index, pair, parents) {
      if (!isMap(parents.at(-1)) || !isMerge(pair.key)) return;
      const value = isAlias(pair.value) ? targets.get(pair.value) : pair.value;
      if (!isSeq(value)) {
        pair.value = mergeInput(pair.value, directSources);
        return;
      }
      const sources = value.items.map(item => mergeInput(item, listMembers));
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
  const holes = new Map<string, { aliases: Alias[]; available: string[]; directSource: boolean; listMember: boolean; setMember: boolean }>();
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
        hole = { aliases: [], available: [...seenAnchors], directSource: false, listMember: false, setMember: false };
        holes.set(node.source, hole);
      }
      hole.aliases.push(node);
      hole.directSource ||= directSources.has(node);
      hole.listMember ||= listMembers.has(node);
      const parent = parents.at(-1);
      const container = parents.at(-2);
      if (isPair(parent) && parent.key === node && isMap(container) && container.tag === SET_TAG) {
        hole.setMember = true;
      }
    },
  });

  if (holes.size === MAX_MISSING_BINDINGS) return false;
  function matches(value: unknown): boolean {
    return !!value && typeof value === 'object' && Object.hasOwn(value, field) &&
      (value as Record<string, unknown>)[field] === expected;
  }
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
  const setEnabled = probe.schema.tags.some(tag => tag.tag === SET_TAG);
  const bindings = [...holes.values()].map((hole, i) => {
    const options: Node[] = [];
    if (hole.directSource || hole.listMember) {
      const maps = () => [mapWith(), mapWith(new Scalar(field)), mapWith(seq(new Scalar(field)))];
      options.push(...maps());
      // An alias used as the operand of << may be a list, but an alias
      // inside that list must be a map. A Set satisfies the AST map shape
      // and, unlike an ordinary map, can also be unpacked as a Set member.
      if (hole.directSource && !hole.listMember) options.push(...maps().map(map => seq(map)));
      if (hole.setMember && setEnabled) {
        for (const key of [field, [field]]) {
          options.push(probe.createNode(new Set([[key, new Scalar(unknownValue)]]), { tag: SET_TAG }));
        }
        options.push(probe.createNode(new Set(), { tag: SET_TAG }));
      }
    } else {
      options.push(new Scalar(`xirang-config-unknown-${i}`), new Scalar(field), seq(new Scalar(field)));
      if (binaryEnabled) options.push(new Scalar(Buffer.from(field)));
      if (hole.setMember) {
        options.push(seq(new Scalar(field), new Scalar(unknownValue)), seq(seq(new Scalar(field)), new Scalar(unknownValue)));
      }
    }
    return { ...hole, names: options.map(representative) };
  });
  // Keep temporary definitions separate from candidate config properties.
  probe.contents = seq(seq(...definitions), root);

  let attempts = 0;
  function verify(index: number): BindingEvidence {
    if (index === bindings.length) {
      if (++attempts > MAX_CONVERSIONS) return 'undetermined';
      try {
        const result = probe.toJS()[1];
        if (result?.[field] === unknownValue) return 'undetermined';
        return matches(result) ? 'legacy' : 'different';
      } catch (error) {
        // A binding rejected by yaml is not a competing field outcome.
        if (error instanceof Error && (error.message === 'Merge sources must be maps or map aliases' ||
          error.message === '.for is not iterable' || error.message === 'Ordered maps must not include duplicate keys')) {
          return 'incompatible';
        }
        return 'undetermined';
      }
    }
    const hole = bindings[index];
    const alternatives = new Set([...hole.names, ...bindings.slice(0, index).flatMap(binding => binding.names), ...hole.available]);
    let found = false;
    for (const name of alternatives) {
      for (const alias of hole.aliases) alias.source = name;
      const evidence = verify(index + 1);
      if (evidence === 'different' || evidence === 'undetermined') return evidence;
      found ||= evidence === 'legacy';
    }
    return found ? 'legacy' : 'incompatible';
  }
  return verify(0) === 'legacy';
}
