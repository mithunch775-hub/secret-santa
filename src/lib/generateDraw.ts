export interface DrawParticipant {
  id: string;
  displayName: string;
  exclusions: string[];
}

export interface DrawAssignment {
  giverId: string;
  receiverId: string;
  receiverName: string;
}

function shuffle<T>(items: T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Generates a valid Secret Santa assignment where:
 * - At least 3 participants are present.
 * - Nobody draws themselves.
 * - Exclusions are mutual: if A excludes B, neither A->B nor B->A is allowed.
 * Throws a descriptive Error if no valid assignment exists.
 */
export function generateDraw(
  participants: DrawParticipant[],
  rng: () => number = Math.random,
): DrawAssignment[] {
  if (participants.length < 3) {
    throw new Error('At least 3 active members are required to run a draw.');
  }

  const byId = new Map<string, DrawParticipant>();
  const forbidden = new Map<string, Set<string>>();

  for (const p of participants) {
    if (byId.has(p.id)) {
      throw new Error(`Duplicate participant id: ${p.id}`);
    }
    byId.set(p.id, p);
    forbidden.set(p.id, new Set([p.id]));
  }

  // Build symmetric (mutual) exclusion sets, ignoring IDs not in active participants.
  for (const p of participants) {
    for (const exId of p.exclusions) {
      if (!byId.has(exId) || exId === p.id) continue;
      forbidden.get(p.id)!.add(exId);
      forbidden.get(exId)!.add(p.id);
    }
  }

  // Precompute shuffled allowed receivers for each giver.
  const candidates = new Map<string, string[]>();
  for (const p of participants) {
    const blocked = forbidden.get(p.id)!;
    const allowed = participants
      .map((other) => other.id)
      .filter((id) => !blocked.has(id));

    if (allowed.length === 0) {
      throw new Error(
        `No valid Secret Santa draw is possible because ${p.displayName} has no eligible matches.`,
      );
    }
    candidates.set(p.id, shuffle(allowed, rng));
  }

  // Order givers by fewest candidates first (MRV heuristic) for fast backtracking.
  const orderedGivers = shuffle(participants, rng).sort(
    (a, b) => candidates.get(a.id)!.length - candidates.get(b.id)!.length,
  );

  const usedReceivers = new Set<string>();
  const chosen = new Map<string, string>();

  function backtrack(index: number): boolean {
    if (index === orderedGivers.length) {
      return true;
    }

    const giver = orderedGivers[index];
    const options = candidates.get(giver.id)!;

    for (const receiverId of options) {
      if (usedReceivers.has(receiverId)) continue;

      usedReceivers.add(receiverId);
      chosen.set(giver.id, receiverId);

      if (backtrack(index + 1)) {
        return true;
      }

      usedReceivers.delete(receiverId);
      chosen.delete(giver.id);
    }

    return false;
  }

  if (!backtrack(0)) {
    throw new Error(
      'No valid Secret Santa draw is possible with the current exclusions. Ask members to remove at least one exclusion and try again.',
    );
  }

  return participants.map((giver) => {
    const receiverId = chosen.get(giver.id)!;
    const receiver = byId.get(receiverId)!;
    return {
      giverId: giver.id,
      receiverId,
      receiverName: receiver.displayName,
    };
  });
}
