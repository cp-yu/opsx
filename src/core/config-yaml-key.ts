import { isAlias, type Scalar } from 'yaml';

/** Match YAML's object-key spelling for an explicit scalar or scalar alias.
 * A scalar's decoded value may be an object (e.g. a YAML 1.1 binary Buffer).
 * In that case YAML stringifies the original key node, so an alias retains
 * its `*anchor` spelling. Merge sources instead retain the JS key in a Map.
 */
export function explicitYamlScalarKey(key: unknown, scalar: Scalar): string {
  const value = scalar.value;
  return String(isAlias(key) && value !== null && typeof value === 'object' ? key : value ?? '');
}
