export const MAX_SKILL_CHARACTERS = 20_000;
export const MAX_REFERENCE_CHARACTERS = 12_500;

export function characterCount(content: string): number {
  return [...content].length;
}
