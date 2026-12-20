import { generateDraw } from './generateDraw';
import type {
  AppUser,
  AssignmentRecord,
  GroupRecord,
  MemberRecord,
} from './types';

const STORAGE_KEY = 'secret_santa_sorted_v1';

interface StoreState {
  currentUserId: string | null;
  users: AppUser[];
  groups: GroupRecord[];
  members: MemberRecord[];
  assignments: AssignmentRecord[];
}

function makeId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

function makeInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i += 1) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return `SANTA-${code}`;
}

function loadState(): StoreState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as StoreState;
    }
  } catch {
    // Ignore corrupted storage and start fresh
  }
  return {
    currentUserId: null,
    users: [],
    groups: [],
    members: [],
    assignments: [],
  };
}

function saveState(state: StoreState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function getCurrentUser(): AppUser | null {
  const state = loadState();
  if (!state.currentUserId) return null;
  return state.users.find((u) => u.id === state.currentUserId) ?? null;
}

export function listUsers(): AppUser[] {
  return loadState().users;
}

export function signInWithEmail(email: string, displayName?: string): AppUser {
  const normalized = email.trim().toLowerCase();
  if (!normalized || !normalized.includes('@')) {
    throw new Error('Please enter a valid email address.');
  }
  const state = loadState();
  let user = state.users.find((u) => u.email === normalized);
  if (!user) {
    const fallbackName = normalized.split('@')[0];
    user = {
      id: makeId('usr'),
      email: normalized,
      displayName: (displayName?.trim() || fallbackName).slice(0, 40),
    };
    state.users.push(user);
  } else if (displayName?.trim()) {
    user.displayName = displayName.trim().slice(0, 40);
  }
  state.currentUserId = user.id;
  saveState(state);
  return user;
}

export function switchUser(userId: string): AppUser {
  const state = loadState();
  const user = state.users.find((u) => u.id === userId);
  if (!user) throw new Error('User not found.');
  state.currentUserId = user.id;
  saveState(state);
  return user;
}

export function signOutUser(): void {
  const state = loadState();
  state.currentUserId = null;
  saveState(state);
}

export function listMyGroups(userId: string): GroupRecord[] {
  const state = loadState();
  const myGroupIds = new Set(
    state.members.filter((m) => m.userId === userId).map((m) => m.groupId),
  );
  return state.groups.filter((g) => myGroupIds.has(g.id));
}

export function getGroupById(groupId: string): GroupRecord | null {
  return loadState().groups.find((g) => g.id === groupId) ?? null;
}

export function getGroupByInviteCode(code: string): GroupRecord | null {
  const cleaned = code.trim().toUpperCase();
  return (
    loadState().groups.find((g) => g.inviteCode.toUpperCase() === cleaned) ?? null
  );
}

export function createGroup(
  user: AppUser,
  name: string,
  budget: string,
): GroupRecord {
  if (!name.trim()) throw new Error('Group name is required.');
  if (!budget.trim()) throw new Error('Budget is required.');

  const state = loadState();
  const group: GroupRecord = {
    id: makeId('grp'),
    name: name.trim(),
    budget: budget.trim(),
    inviteCode: makeInviteCode(),
    organizerId: user.id,
    status: 'OPEN',
    drawVersion: 0,
    createdAt: new Date().toISOString(),
  };
  const member: MemberRecord = {
    id: makeId('mem'),
    groupId: group.id,
    userId: user.id,
    displayName: user.displayName,
    exclusions: [],
    isActive: true,
  };
  state.groups.unshift(group);
  state.members.push(member);
  saveState(state);
  return group;
}

export function joinGroupByCode(user: AppUser, rawCodeOrLink: string): GroupRecord {
  const raw = rawCodeOrLink.trim();
  const inviteParamMatch = raw.match(/invite=([A-Za-z0-9-]+)/i);
  const code = (inviteParamMatch ? inviteParamMatch[1] : raw).toUpperCase();

  const state = loadState();
  const group = state.groups.find((g) => g.inviteCode.toUpperCase() === code);
  if (!group) {
    throw new Error(`No group found for invite code "${code}".`);
  }

  const existing = state.members.find(
    (m) => m.groupId === group.id && m.userId === user.id,
  );
  if (existing) {
    return group;
  }

  if (group.status !== 'OPEN') {
    throw new Error('This group has already run its draw and is closed to new members.');
  }

  state.members.push({
    id: makeId('mem'),
    groupId: group.id,
    userId: user.id,
    displayName: user.displayName,
    exclusions: [],
    isActive: true,
  });
  saveState(state);
  return group;
}

export function listGroupMembers(groupId: string): MemberRecord[] {
  return loadState().members.filter((m) => m.groupId === groupId);
}

export function updateMyExclusions(
  groupId: string,
  userId: string,
  exclusions: string[],
): MemberRecord {
  const state = loadState();
  const group = state.groups.find((g) => g.id === groupId);
  if (!group) throw new Error('Group not found.');
  if (group.status !== 'OPEN') {
    throw new Error('Exclusions are locked after the draw has been run.');
  }

  const member = state.members.find(
    (m) => m.groupId === groupId && m.userId === userId,
  );
  if (!member) throw new Error('You are not a member of this group.');

  member.exclusions = exclusions.filter((id) => id !== member.id);
  saveState(state);
  return member;
}

export function runGroupDraw(
  groupId: string,
  callerUserId: string,
  dropoutMemberId?: string,
): GroupRecord {
  const state = loadState();
  const group = state.groups.find((g) => g.id === groupId);
  if (!group) throw new Error('Group not found.');
  if (group.organizerId !== callerUserId) {
    throw new Error('Only the group organizer can run or re-run the draw.');
  }

  const groupMembers = state.members.filter((m) => m.groupId === groupId);
  const candidateActive = groupMembers.filter((m) =>
    dropoutMemberId ? m.isActive && m.id !== dropoutMemberId : m.isActive,
  );

  // Pure solver runs BEFORE any state mutation so failures keep the old draw intact.
  const drawResult = generateDraw(
    candidateActive.map((m) => ({
      id: m.id,
      displayName: m.displayName,
      exclusions: m.exclusions,
    })),
  );

  if (dropoutMemberId) {
    const dropped = groupMembers.find((m) => m.id === dropoutMemberId);
    if (!dropped) throw new Error('Dropout member not found.');
    dropped.isActive = false;
  }

  const nextVersion = group.drawVersion + 1;
  const memberById = new Map(candidateActive.map((m) => [m.id, m]));

  for (const item of drawResult) {
    const giver = memberById.get(item.giverId)!;
    state.assignments.push({
      id: makeId('asg'),
      groupId: group.id,
      drawVersion: nextVersion,
      giverUserId: giver.userId,
      receiverMemberId: item.receiverId,
      receiverName: item.receiverName,
    });
  }

  group.status = 'DRAWN';
  group.drawVersion = nextVersion;
  saveState(state);
  return group;
}

export function getMyAssignment(
  groupId: string,
  userId: string,
): AssignmentRecord | null {
  const state = loadState();
  const group = state.groups.find((g) => g.id === groupId);
  if (!group || group.drawVersion === 0) return null;

  return (
    state.assignments.find(
      (a) =>
        a.groupId === groupId &&
        a.drawVersion === group.drawVersion &&
        a.giverUserId === userId,
    ) ?? null
  );
}

/**
 * Seeds a 4-friend cross-city demo group so a presenter can demonstrate
 * invite links, mutual exclusions, private reveals, and late-dropout re-draw in 1 click.
 */
export function seedDemoExchange(): GroupRecord {
  const state: StoreState = {
    currentUserId: 'demo_alice',
    users: [
      { id: 'demo_alice', email: 'alice@demo.dev', displayName: 'Alice (Bengaluru)' },
      { id: 'demo_bob', email: 'bob@demo.dev', displayName: 'Bob (Delhi)' },
      { id: 'demo_charlie', email: 'charlie@demo.dev', displayName: 'Charlie (Mumbai)' },
      { id: 'demo_diana', email: 'diana@demo.dev', displayName: 'Diana (Pune)' },
    ],
    groups: [
      {
        id: 'demo_grp',
        name: 'Winter Hacks Cross-City Exchange',
        budget: '₹1,000',
        inviteCode: 'SANTA-DEMO26',
        organizerId: 'demo_alice',
        status: 'OPEN',
        drawVersion: 0,
        createdAt: new Date().toISOString(),
      },
    ],
    members: [
      {
        id: 'mem_alice',
        groupId: 'demo_grp',
        userId: 'demo_alice',
        displayName: 'Alice (Bengaluru)',
        exclusions: ['mem_bob'],
        isActive: true,
      },
      {
        id: 'mem_bob',
        groupId: 'demo_grp',
        userId: 'demo_bob',
        displayName: 'Bob (Delhi)',
        exclusions: [],
        isActive: true,
      },
      {
        id: 'mem_charlie',
        groupId: 'demo_grp',
        userId: 'demo_charlie',
        displayName: 'Charlie (Mumbai)',
        exclusions: ['mem_diana'],
        isActive: true,
      },
      {
        id: 'mem_diana',
        groupId: 'demo_grp',
        userId: 'demo_diana',
        displayName: 'Diana (Pune)',
        exclusions: [],
        isActive: true,
      },
    ],
    assignments: [],
  };

  saveState(state);
  return state.groups[0];
}
