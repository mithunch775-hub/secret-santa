import { useEffect, useState } from 'react';
import {
  getCurrentUser,
  listUsers,
  signInWithEmail,
  signOutUser,
  switchUser,
} from './lib/localStore';
import type { AppUser } from './lib/types';
import { AssignmentPage } from './pages/AssignmentPage';
import { GroupLobbyPage } from './pages/GroupLobbyPage';
import { HomePage } from './pages/HomePage';

type Screen =
  | { name: 'home' }
  | { name: 'lobby'; groupId: string }
  | { name: 'match'; groupId: string };

interface AppProps {
  hasOutputs: boolean;
}

function getInviteFromUrl(): string {
  const params = new URLSearchParams(window.location.search);
  return params.get('invite') ?? '';
}

function App({ hasOutputs }: AppProps) {
  const [user, setUser] = useState<AppUser | null>(() => getCurrentUser());
  const [users, setUsers] = useState<AppUser[]>(() => listUsers());
  const [screen, setScreen] = useState<Screen>({ name: 'home' });
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [inviteCode] = useState<string>(() => getInviteFromUrl());

  function refreshUserState() {
    setUser(getCurrentUser());
    setUsers(listUsers());
  }

  useEffect(() => {
    if (inviteCode) {
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, [inviteCode]);

  function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    try {
      signInWithEmail(email, displayName);
      refreshUserState();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in failed.');
    }
  }

  function handleSwitchUser(userId: string) {
    switchUser(userId);
    refreshUserState();
  }

  function handleSignOut() {
    signOutUser();
    setUser(null);
    setScreen({ name: 'home' });
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div
          className="brand"
          role="button"
          tabIndex={0}
          onClick={() => setScreen({ name: 'home' })}
          onKeyDown={(e) => {
            if (e.key === 'Enter') setScreen({ name: 'home' });
          }}
        >
          <span className="brand-mark">🎁</span>
          <div>
            <h1>Secret Santa, Sorted</h1>
            <span className="muted small">
              {hasOutputs ? 'AWS Amplify Connected' : 'Instant Demo Mode'}
            </span>
          </div>
        </div>

        {user && (
          <div className="topbar-actions">
            {users.length > 1 && (
              <label className="switcher">
                <span className="muted small">Demo User:</span>
                <select
                  value={user.id}
                  onChange={(e) => handleSwitchUser(e.target.value)}
                >
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.displayName}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <span className="pill ok">{user.displayName}</span>
            <button type="button" className="btn ghost" onClick={handleSignOut}>
              Sign out
            </button>
          </div>
        )}
      </header>

      <main className="container">
        {!user ? (
          <section className="card auth-card">
            <h2>Sign in to join or host an exchange</h2>
            <p className="muted">
              Enter your email and display name to continue
              {inviteCode ? ` (invite code: ${inviteCode})` : ''}.
            </p>
            {authError && <div className="alert error">{authError}</div>}
            <form onSubmit={handleSignIn} className="form">
              <label>
                Email
                <input
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </label>
              <label>
                Display Name
                <input
                  type="text"
                  placeholder="e.g. Alice (Bengaluru)"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  required
                />
              </label>
              <button type="submit" className="btn primary">
                Continue
              </button>
            </form>
          </section>
        ) : screen.name === 'home' ? (
          <HomePage
            user={user}
            initialInviteCode={inviteCode}
            onOpenGroup={(groupId) => setScreen({ name: 'lobby', groupId })}
            onRefreshUser={refreshUserState}
          />
        ) : screen.name === 'lobby' ? (
          <GroupLobbyPage
            key={`${screen.groupId}-${user.id}`}
            groupId={screen.groupId}
            user={user}
            onBack={() => setScreen({ name: 'home' })}
            onViewMatch={(groupId) => setScreen({ name: 'match', groupId })}
          />
        ) : (
          <AssignmentPage
            key={`${screen.groupId}-${user.id}`}
            groupId={screen.groupId}
            user={user}
            onBackToLobby={() =>
              setScreen({ name: 'lobby', groupId: screen.groupId })
            }
          />
        )}
      </main>
    </div>
  );
}

export default App;
