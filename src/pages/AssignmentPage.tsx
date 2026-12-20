import { useState } from 'react';
import { getGroupById, getMyAssignment } from '../lib/localStore';
import type { AppUser } from '../lib/types';

interface AssignmentPageProps {
  groupId: string;
  user: AppUser;
  onBackToLobby: () => void;
}

export function AssignmentPage({
  groupId,
  user,
  onBackToLobby,
}: AssignmentPageProps) {
  const [revealed, setRevealed] = useState(false);
  const group = getGroupById(groupId);
  const assignment = getMyAssignment(groupId, user.id);

  if (!group) {
    return (
      <div className="card">
        <p>Group not found.</p>
        <button type="button" className="btn secondary" onClick={onBackToLobby}>
          Back to Lobby
        </button>
      </div>
    );
  }

  return (
    <div className="stack">
      <div className="row-between">
        <button type="button" className="btn ghost" onClick={onBackToLobby}>
          ← Back to Group Lobby
        </button>
        <span className="pill ok">Draw v{group.drawVersion}</span>
      </div>

      <section className="card match-card">
        <span className="badge">🔒 Private Assignment</span>
        <h2>{group.name}</h2>
        <p className="muted">
          Signed in as <strong>{user.displayName}</strong> · Gift Budget:{' '}
          <strong>{group.budget}</strong>
        </p>

        {!assignment ? (
          <div className="alert error">
            No active assignment found for your account in this draw.
          </div>
        ) : (
          <div className="reveal-box">
            <p className="muted small">
              Only you can see this match. Keep it hidden while sharing your
              screen!
            </p>
            <div className={`reveal-name ${revealed ? 'revealed' : ''}`}>
              {revealed ? `🎁 ${assignment.receiverName}` : '• • • • • • • •'}
            </div>
            <button
              type="button"
              className={`btn ${revealed ? 'secondary' : 'gold'}`}
              onClick={() => setRevealed((v) => !v)}
            >
              {revealed ? 'Hide My Match' : 'Reveal My Secret Santa Match'}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
