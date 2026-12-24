/** A party's colour for lines and markers, from styles.css, where dark mode lifts the dark ones so they show. */
export function colourOf(partyId: string): string {
  return `var(--party-${partyId}, #9a9a9a)`;
}
