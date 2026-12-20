import { useState } from 'react';
import {
  getGroupById,
  listGroupMembers,
  runGroupDraw,
  updateMyExclusions,
} from '../lib/localStore';
import type { AppUser, GroupRecord, MemberRecord } from '../lib/types';

interface GroupLobbyPageProps {
  groupId: string;
  user: AppUser;
  onBack: () => void;
  onViewMatch: (groupId: string) => void;
}

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function GroupLobbyPage({
  groupId,
  user,
  onBack,
  onViewMatch,
}: GroupLobbyPageProps) {
  const [group, setGroup] = useState<GroupRecord | null>(() => getGroupById(groupId));
  const [members, setMembers] = useState<MemberRecord[]>(() =>
    listGroupMembers(groupId),
  );
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  function refresh() {
    setGroup(getGroupById(groupId));
    setMembers(listGroupMembers(groupId));
  }

  if (!group) {
    return (
      <div className="card">
        <p>Group not found.</p>
        <button type="button" className="btn secondary" onClick={onBack}>
          Back to Home
        </button>
      </div>
    );
  }

  const isOrganizer = group.organizerId === user.id;
  const activeMembers = members.filter((m) => m.isActive);
  const myMember = members.find((m) => m.userId === user.id);
  const inviteUrl = `${window.location.origin}/?invite=${group.inviteCode}`;

  async function handleCopyInvite() {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setNotice(`Share this invite code: ${group?.inviteCode}`);
    }
  }

  function handleToggleExclusion(targetMemberId: string) {
    if (!myMember || group?.status !== 'OPEN') return;
    setError(null);
    setNotice(null);
    const exists = myMember.exclusions.includes(targetMemberId);
    const next = exists
      ? myMember.exclusions.filter((id) => id !== targetMemberId)
      : [...myMember.exclusions, targetMemberId];
    try {
      updateMyExclusions(group.id, user.id, next);
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update exclusions.');
    }
  }

  function handleRunDraw() {
    if (!group) return;
    setError(null);
    setNotice(null);
    try {
      const updated = runGroupDraw(group.id, user.id);
      refresh();
      setNotice(
        `Draw #${updated.drawVersion} complete! Every member can now view only their own match.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Draw failed.');
    }
  }

  function handleDropoutRedraw(member: MemberRecord) {
    if (!group) return;
    setError(null);
    setNotice(null);
    try {
      const updated = runGroupDraw(group.id, user.id, member.id);
      refresh();
      setNotice(
        `${member.displayName} marked as dropped out. Safe re-draw #${updated.drawVersion} completed!`,
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? `${err.message} Previous draw (#${group.drawVersion}) remains unchanged.`
          : 'Re-draw failed; previous draw kept unchanged.',
      );
    }
  }

  return (
    <div className="stack">
      <div className="row-between">
        <button type="button" className="btn ghost" onClick={onBack}>
          ← All Groups
        </button>
        {group.status === 'DRAWN' && myMember?.isActive && (
          <button
            type="button"
            className="btn gold"
            onClick={() => onViewMatch(group.id)}
          >
            🎁 View My Private Match →
          </button>
        )}
      </div>

      {error && <div className="alert error">{error}</div>}
      {notice && <div className="alert success">{notice}</div>}

      <section className="card">
        <div className="row-between wrap">
          <div>
            <span className="badge">Exchange Lobby</span>
            <h2>{group.name}</h2>
          </div>
          <div className="invite-box">
            <code>{group.inviteCode}</code>
            <button
              type="button"
              className="btn secondary small"
              onClick={handleCopyInvite}
            >
              {copied ? 'Copied!' : 'Copy Invite Link'}
            </button>
          </div>
        </div>

        <div className="grid-3" style={{ marginTop: '1rem' }}>
          <div className="stat-card">
            <div className="stat-label">Gift Budget</div>
            <div className="stat-value">{group.budget}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Active Members</div>
            <div className="stat-value">{activeMembers.length}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Exchange Status</div>
            <div className="stat-value">
              {group.status === 'DRAWN'
                ? `Drawn (v${group.drawVersion})`
                : 'Open for Joining'}
            </div>
          </div>
        </div>
      </section>

      <div className="grid-2">
        <section className="card">
          <h3>Members ({activeMembers.length} active)</h3>
          <ul className="list">
            {members.map((m) => (
              <li key={m.id} className="list-row">
                <div className="member-info">
                  <span className="avatar">{getInitials(m.displayName)}</span>
                  <span className={!m.isActive ? 'strike muted' : ''}>
                    {m.displayName}
                  </span>
                  {m.userId === group.organizerId && (
                    <span className="pill">Organizer</span>
                  )}
                  {m.userId === user.id && <span className="pill ok">You</span>}
                  {!m.isActive && <span className="pill warn">Dropped out</span>}
                </div>
                {isOrganizer &&
                  group.status === 'DRAWN' &&
                  m.isActive &&
                  m.userId !== user.id && (
                    <button
                      type="button"
                      className="btn danger-outline small"
                      onClick={() => handleDropoutRedraw(m)}
                    >
                      Dropout & Re-draw
                    </button>
                  )}
              </li>
            ))}
          </ul>

          {isOrganizer && group.status === 'OPEN' && (
            <div className="card-footer">
              <p className="muted small">
                Run the draw only after everyone has joined and set their
                exclusions (minimum 3 active members).
              </p>
              <button
                type="button"
                className="btn primary"
                disabled={activeMembers.length < 3}
                onClick={handleRunDraw}
              >
                🎲 Run Secret Santa Draw
              </button>
            </div>
          )}
        </section>

        <section className="card">
          <h3>My Exclusions (Mutual)</h3>
          <p className="muted small">
            Select anyone you must <strong>not</strong> be matched with.
            Exclusions are mutual: neither of you can draw the other.
          </p>
          {!myMember ? (
            <p className="muted">You are not a member of this group.</p>
          ) : (
            <ul className="list">
              {activeMembers
                .filter((m) => m.id !== myMember.id)
                .map((other) => {
                  const checked = myMember.exclusions.includes(other.id);
                  return (
                    <li key={other.id} className="list-row">
                      <label className="checkbox-row">
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={group.status !== 'OPEN'}
                          onChange={() => handleToggleExclusion(other.id)}
                        />
                        <span>{other.displayName}</span>
                      </label>
                    </li>
                  );
                })}
            </ul>
          )}
          {group.status === 'DRAWN' && (
            <p className="muted small" style={{ marginTop: '0.75rem' }}>
              Exclusions are locked now that the draw is complete.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
