import links from '../data/policy-links.json';

const OPPOSITES = links.opposites as [string, string][];
export const OVERLAPS = links.overlaps as string[][];

/** The policies that cannot sit in the same programme as this one. */
export function oppositesOf(id: string): string[] {
  return OPPOSITES.flatMap(([a, b]) => (a === id ? [b] : b === id ? [a] : []));
}
