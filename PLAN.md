# Secret Santa, Sorted — Build Plan

Target: AWS x WeMakeDevs Winter Hacks (20-hour build within ~30h window, finishing by Sunday afternoon)  
Stack: React + Vite + TypeScript, AWS Amplify Gen 2 (Cognito, AppSync/DynamoDB, Lambda)

---

## 1. User Stories

### Organizer
- As an organizer, I can sign in with my email and create a gift exchange group with a name and budget.
- As an organizer, I can copy a shareable invite link so friends in other cities can join easily.
- As an organizer, I can see who has joined the group and wait until everyone has joined before running the draw.
- As an organizer, I can trigger the Secret Santa draw once at least 3 active members have joined.
- As an organizer, if a member drops out late, I can mark them inactive and trigger a safe re-draw that respects all remaining exclusions (or keeps the previous draw unchanged if a valid re-draw is impossible).

### Member
- As a member, I can open an invite link, sign up/sign in with my email, and join the group with my display name.
- As a member, I can select people in the group I must NOT be matched with, and edit my own exclusions until the organizer runs the draw.
- As a member, I can privately view only my own Secret Santa recipient and the group budget—never anyone else's match.
- As a member, if a re-draw happens due to a dropout, I see my updated assignment clearly.

---

## 2. The 3 Screens

1. **Home / Join Screen (`/`, `/join/:inviteCode`)**
   - Email sign-in / sign-up via Cognito.
   - Create a new group (group name + budget) or join an existing group via invite link/code.
   - List of groups the user belongs to.

2. **Group Lobby & Exclusions Screen (`/group/:groupId`)**
   - Displays group name, budget, status (`OPEN` / `DRAWN`), and a one-click "Copy Invite Link" button.
   - Lists active members.
   - Exclusion selector: checkboxes for the signed-in member to edit **only their own** exclusions while `status === OPEN`.
   - Organizer controls: "Run Draw" button (when `OPEN`, after everyone has joined) and "Mark Dropout & Re-draw" action (when `DRAWN`).

3. **My Private Assignment Screen (`/group/:groupId/match`)**
   - Fetches only the signed-in user's `Assignment` record for the latest `drawVersion`.
   - Includes a "Reveal / Hide Match" toggle (handy for live demos and screen sharing).
   - Shows the recipient's name, group budget, and draw version/status.

---

## 3. Data Model & Authorization (Amplify Data / AppSync + DynamoDB)

### `Group`
- `id`: ID (primary key)
- `name`: string (required)
- `budget`: string (required, e.g. `"₹1,000"` or `"$25"`)
- `inviteCode`: string (required, indexed for lookup)
- `organizerId`: string (Cognito `sub` of creator)
- `status`: enum (`OPEN`, `DRAWN`)
- `drawVersion`: integer (default `0`, incremented on each successful draw/re-draw)

### `Member`
- `id`: ID (primary key)
- `groupId`: string (indexed, belongs to `Group`)
- `userId`: string (Cognito `sub` — owner field)
- `displayName`: string (required)
- `exclusions`: string[] (array of `Member.id`s this person cannot draw)
- `isActive`: boolean (default `true`; set to `false` on late dropout)
- **Authorization**:
  - Any authenticated user in the group can read active members (for lobby & exclusion picker).
  - Members can **only** create/update their **own** `Member` record (`userId == identity.sub`); the organizer can mark a member `isActive = false` for late dropouts.

### `Assignment`
- `id`: ID (primary key)
- `groupId`: string (indexed)
- `drawVersion`: integer (required)
- `giverUserId`: string (Cognito `sub` — owner field)
- `receiverName`: string (required)
- `receiverMemberId`: string (required)
- **Authorization**:
  - Only the `run-draw` Lambda writes `Assignment` records (via IAM / backend client).
  - Clients can **only** `read` where `giverUserId == identity.sub` (owner-based auth), ensuring no user can query another user's match.

### Draw & Exclusion Rules
- **Mutual Exclusions**: Exclusions are symmetric—if Member A excludes Member B, the draw avoids **both** A → B and B → A.
- **Timing**: Members can edit their own exclusions while the group is `OPEN`. The organizer runs the draw only after everyone has joined.
- **Custom Mutation (`runDraw`)**: Exposed via `a.handler.function(runDraw)` on the Amplify Data schema.
  - Verifies the caller (`identity.sub`) matches `group.organizerId` before doing anything.
  - Checks that at least 3 active members remain.
  - Calls the pure `generateDraw` function (`src/lib/generateDraw.ts`).
  - **Safe Re-draw on Failure**: If fewer than 3 active members remain or `generateDraw` cannot find a valid assignment with the remaining exclusions, `runDraw` returns a clear error and **keeps the previous `drawVersion` and `Assignment` records unchanged**.

---

## 4. Folder Structure

```text
secret-santa-sorted/
├── amplify/
│   ├── auth/
│   │   └── resource.ts              # Cognito email login config
│   ├── data/
│   │   └── resource.ts              # Group, Member, Assignment schemas + runDraw mutation
│   ├── functions/
│   │   └── run-draw/
│   │       ├── resource.ts          # Lambda definition
│   │       └── handler.ts           # Verifies organizer, loads data, imports generateDraw
│   └── backend.ts                   # Connects auth, data, and functions
├── src/
│   ├── components/                  # Reusable UI (Navbar, CopyLinkButton, RevealCard)
│   ├── lib/
│   │   ├── generateDraw.ts          # Pure constraint-satisfaction draw algorithm
│   │   └── generateDraw.test.ts     # Unit tests for draw & mutual exclusion rules
│   ├── pages/
│   │   ├── HomePage.tsx             # Screen 1: Auth, Create/Join group
│   │   ├── GroupLobbyPage.tsx       # Screen 2: Members, exclusions, draw controls
│   │   └── AssignmentPage.tsx       # Screen 3: Private match reveal
│   ├── App.tsx                      # Routes + Amplify Authenticator wrapper
│   └── main.tsx                     # Amplify.configure(outputs) + React root
├── .gitignore
├── DEMO_SCRIPT.md
├── PLAN.md
├── README.md
├── package.json
└── vite.config.ts
```

---

## 5. Build Order & Milestones (~20 Hours)

1. **Milestone 1 — Scaffold & Deploy (~2h)**
   - Initialize Vite + React + TS and Amplify Gen 2.
   - Configure Cognito email auth and starter data schema.
   - Verify `npx ampx sandbox` deploys and blank app loads locally.

2. **Milestone 2 — Group Creation & Invite Flow (~3h)**
   - Implement `Group` and `Member` models with owner-only edit rules on `Member`.
   - Build Screen 1 (Create Group + Join via `/join/:inviteCode`).

3. **Milestone 3 — Group Lobby & Exclusions (~3h)**
   - Build Screen 2 showing active members, budget, and copyable invite link.
   - Let each member edit their own exclusion list while `status === OPEN`.

4. **Milestone 4 — Pure Draw Algorithm, Unit Tests & Lambda (~5h)**
   - Implement `src/lib/generateDraw.ts` (mutual exclusions, no self-match, backtracking solver) and `src/lib/generateDraw.test.ts`.
   - Wire `runDraw` via `a.handler.function()` in Amplify Data; verify caller is `organizerId` and lock `Assignment` reads to `giverUserId` owner only.

5. **Milestone 5 — Private Match Screen & Late-Dropout Re-draw (~3h)**
   - Build Screen 3 with Reveal/Hide toggle.
   - Implement organizer "Mark Dropout & Re-draw" flow: if < 3 active members remain or re-draw is impossible, show a clear error and leave the previous draw unchanged.

6. **Milestone 6 — Polish, Docs & Demo Recording (~4h)**
   - Improve UX for strangers (clear labels, loading/error states, mobile layout) and test end-to-end with 4+ separate Cognito accounts.
   - Write `README.md` (setup, architecture, AWS services) and `DEMO_SCRIPT.md`.
   - Record and verify the 3-minute demo video.
