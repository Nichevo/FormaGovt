import type { Party } from '../data/schema';
import { leaderOf } from './dialogue';
import { bestPersonFor, PORTFOLIOS, type PortfolioId } from './negotiation';
import type { GameState } from './game';

export interface CabinetSeat {
  role: string;
  person: string;
  partyId: string;
}

/**
 * The cabinet the deals produce: the player's leader is Prime Minister, partners
 * hold the roles they were promised, and the player fills the rest from its own
 * MPs where it has someone with the skills.
 */
export function cabinetOf(state: GameState, parties: Party[]): CabinetSeat[] {
  const player = parties.find((p) => p.id === state.playerId)!;
  // Only what was signed counts, not a change still going through sign-off.
  const promised = new Map<PortfolioId, string>(
    Object.entries(state.partners).flatMap(([id, p]) => (p.status === 'signed' ? (p.deal?.portfolios ?? []).map((role) => [role, id] as const) : [])),
  );
  const leader = leaderOf(player);
  const leaderId = player.people.find((p) => p.name === leader)?.id;
  const seats: CabinetSeat[] = [{ role: 'Prime Minister', person: leader, partyId: player.id }];
  for (const portfolio of PORTFOLIOS) {
    const holderId = promised.get(portfolio.id) ?? player.id;
    const holder = parties.find((p) => p.id === holderId)!;
    // The Prime Minister cannot also be the deputy.
    const person = bestPersonFor(holder, portfolio.id, portfolio.id === 'deputy-pm' && holderId === player.id ? leaderId : undefined);
    seats.push({
      role: portfolio.label,
      person: person?.name ?? `${holder.name} MP`,
      partyId: holder.id,
    });
  }
  return seats;
}
