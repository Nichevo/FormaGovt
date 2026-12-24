import { z } from 'zod';
import data from './positions.json';

const PositionSchema = z.object({
  partyId: z.string(),
  policyId: z.string(),
  reaction: z.union([z.literal(-2), z.literal(-1), z.literal(0), z.literal(1)]),
  note: z.string().min(10),
  sourceUrl: z.string().url(),
});
/** What a party has said publicly about another party's policy, with its source. */
export type StatedPosition = z.infer<typeof PositionSchema>;

export const POSITIONS: StatedPosition[] = z.array(PositionSchema).parse(data.positions);

const BY_KEY = new Map(POSITIONS.map((p) => [`${p.partyId} ${p.policyId}`, p]));

export function statedPosition(partyId: string, policyId: string): StatedPosition | undefined {
  return BY_KEY.get(`${partyId} ${policyId}`);
}
