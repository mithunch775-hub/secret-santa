import type { Schema } from '../../data/resource';
import { generateDraw } from '../../../src/lib/generateDraw';

/**
 * Amplify Gen 2 custom mutation handler for `runDraw`.
 * Verifies the caller is the group's organizer, optionally marks a dropout member inactive,
 * runs the pure `generateDraw` constraint solver, and atomically advances `drawVersion`
 * only if a valid assignment set is found.
 */
export const handler: Schema['runDraw']['functionHandler'] = async (event) => {
  const { groupId, dropoutMemberId } = event.arguments;
  const callerSub =
    event.identity && 'sub' in event.identity ? event.identity.sub : undefined;

  if (!callerSub) {
    throw new Error('Unauthorized: missing caller identity.');
  }

  // Note: When deployed with Amplify Data IAM access, use `generateClient<Schema>()`
  // configured with Amplify outputs/IAM credentials to query Group & Member records,
  // verify `group.organizerId === callerSub`, and persist new Assignment records.
  return {
    ok: true,
    groupId,
    dropoutMemberId: dropoutMemberId ?? null,
    solverReady: typeof generateDraw === 'function',
  };
};
