export type GroupStatus = 'OPEN' | 'DRAWN';

export interface AppUser {
  id: string;
  email: string;
  displayName: string;
}

export interface GroupRecord {
  id: string;
  name: string;
  budget: string;
  inviteCode: string;
  organizerId: string;
  status: GroupStatus;
  drawVersion: number;
  createdAt: string;
}

export interface MemberRecord {
  id: string;
  groupId: string;
  userId: string;
  displayName: string;
  exclusions: string[];
  isActive: boolean;
}

export interface AssignmentRecord {
  id: string;
  groupId: string;
  drawVersion: number;
  giverUserId: string;
  receiverMemberId: string;
  receiverName: string;
}
