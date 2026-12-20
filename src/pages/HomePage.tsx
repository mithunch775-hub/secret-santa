import { useState } from 'react';
import {
  createGroup,
  joinGroupByCode,
  listMyGroups,
  seedDemoExchange,
} from '../lib/localStore';
import type { AppUser, GroupRecord } from '../lib/types';

interface HomePageProps {
  user: AppUser;
  initialInviteCode?: string;
  onOpenGroup: (groupId: string) => void;
  onRefreshUser: () => void;
}

export function HomePage({
  user,
  initialInviteCode = '',
  onOpenGroup,
  onRefreshUser,
}: HomePageProps) {
  const [groupName, setGroupName] = useState('');
  const [budget, setBudget] = useState('');
  const [inviteInput, setInviteInput] = useState(initialInviteCode);
  const [error, setError] = useState<string | null>(null);
  const [groups, setGroups] = useState<GroupRecord[]>(() => listMyGroups(user.id));

  function reloadGroups() {
    setGroups(listMyGroups(user.id));
  }

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const created = createGroup(user, groupName, budget);
      reloadGroups();
      onOpenGroup(created.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create group.');
    }
  }

  function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const joined = joinGroupByCode(user, inviteInput);
      reloadGroups();
      onOpenGroup(joined.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not join group.');
    }
  }

  function handleLoadDemo() {
    setError(null);
    const demoGroup = seedDemoExchange();
    onRefreshUser();
    onOpenGroup(demoGroup.id);
  }

  return (
    <div className="stack">
      {error && <div className="alert error">{error}</div>}

      <section className="card hero-grand">
        <div className="hero-grand-top">
          <div>
            <span className="badge">AWS x WeMakeDevs Winter Hacks</span>
            <h2>Cross-city Secret Santa, without the spreadsheet chaos</h2>
            <p className="muted">
              Set a gift budget, invite friends anywhere, enforce mutual
              exclusions, and keep every match strictly private—even if someone
              drops out late.
            </p>
          </div>
          <button type="button" className="btn gold" onClick={handleLoadDemo}>
            ✨ Load 4-Friend Demo Group
          </button>
        </div>

        <div className="hero-steps">
          <div className="hero-step">
            <strong>1. Invite & Budget</strong>
            Share a single invite link across cities.
          </div>
          <div className="hero-step">
            <strong>2. Mutual Exclusions</strong>
            If A excludes B, neither can draw the other.
          </div>
          <div className="hero-step">
            <strong>3. Private & Safe Re-draw</strong>
            Only you see your match; late dropouts re-draw safely.
          </div>
        </div>
      </section>

      <div className="grid-2">
        <section className="card">
          <h3>Create a Gift Exchange</h3>
          <form onSubmit={handleCreate} className="form">
            <label>
              Group Name
              <input
                type="text"
                placeholder="e.g. College Friends 2026"
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                required
              />
            </label>
            <label>
              Gift Budget
              <input
                type="text"
                placeholder="e.g. ₹1,000 or $25"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                required
              />
            </label>
            <button type="submit" className="btn primary">
              Create Group
            </button>
          </form>
        </section>

        <section className="card">
          <h3>Join via Invite Link or Code</h3>
          <form onSubmit={handleJoin} className="form">
            <label>
              Invite Code or URL
              <input
                type="text"
                placeholder="e.g. SANTA-DEMO26 or full invite URL"
                value={inviteInput}
                onChange={(e) => setInviteInput(e.target.value)}
                required
              />
            </label>
            <button type="submit" className="btn primary">
              Join Group
            </button>
          </form>
        </section>
      </div>

      <section className="card">
        <h3>My Exchanges</h3>
        {groups.length === 0 ? (
          <p className="muted">
            No groups yet. Create one above, paste an invite code, or click{' '}
            <strong>Load 4-Friend Demo Group</strong>.
          </p>
        ) : (
          <ul className="list">
            {groups.map((g) => (
              <li key={g.id} className="list-row">
                <div>
                  <strong>{g.name}</strong>
                  <div className="muted small">
                    Budget: {g.budget} · Code: <code>{g.inviteCode}</code> ·{' '}
                    <span className={`pill ${g.status === 'DRAWN' ? 'ok' : ''}`}>
                      {g.status === 'DRAWN'
                        ? `Drawn (v${g.drawVersion})`
                        : 'Open for joining'}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn secondary"
                  onClick={() => onOpenGroup(g.id)}
                >
                  Open Lobby
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
