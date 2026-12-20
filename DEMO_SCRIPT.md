# Secret Santa, Sorted — 3-Minute Demo Video Script

Total length: **~2:50 – 3:00**  
Setup before recording:
1. Run `npm run dev` (or open your deployed URL).
2. Sign in with any email/name (e.g., `alice@demo.dev` / `Alice (Bengaluru)`).
3. Keep Screen Recorder (OBS / Windows Game Bar `Win+G` / Loom) ready.

---

## 0:00 – 0:30 | Hook & Problem
- **Say**: "Hi! I'm [Your Name], and this is **Secret Santa, Sorted** for the AWS x WeMakeDevs Winter Hacks. When friends live in different cities, organizing a Secret Santa usually means messy spreadsheets, someone accidentally seeing everyone else's match, or chaos when a friend drops out at the last minute."
- **Show**: Home screen of **Secret Santa, Sorted**.

## 0:30 – 1:10 | Create / Load Exchange & Invite Link
- **Say**: "Here's how it works. An organizer creates an exchange with a budget and shares a one-click invite link. For this demo, I'll load a 4-friend cross-city group: Alice in Bengaluru, Bob in Delhi, Charlie in Mumbai, and Diana in Pune."
- **Click**: **Load 4-Friend Demo Group**.
- **Show**: Group Lobby (`Winter Hacks Cross-City Exchange`, Budget `₹1,000`, `Copy Invite Link` button, 4 active members).

## 1:10 – 1:50 | Mutual Exclusions & Running the Draw
- **Say**: "Before the draw, each member sets who they must NOT be matched with—for example, Alice excludes Bob. Exclusions are mutual, so neither Alice nor Bob can draw the other. Once everyone has joined, the organizer runs the draw."
- **Show**: Alice's exclusion checkbox checked for Bob.
- **Click**: **Run Secret Santa Draw**.
- **Show**: Status updates to `Drawn (v1)`.

## 1:50 – 2:25 | Private Match Reveal (Zero Leaks)
- **Say**: "Now each friend only sees their own private assignment. Even on a screen share, the match stays hidden until you click Reveal."
- **Click**: **View My Private Match →** → **Reveal My Secret Santa Match**.
- **Show**: Alice's match (not Alice, and not Bob!).
- **Switch Demo User** in the top bar to **Bob (Delhi)** → show Bob's private match (also not Bob and not Alice!).

## 2:25 – 2:55 | Late Dropout & Safe Re-Draw + Architecture
- **Switch Demo User** back to **Alice (Bengaluru)** → **← Back to Group Lobby**.
- **Say**: "What if Diana drops out at the last minute? The organizer clicks **Dropout & Re-draw**. Our constraint-satisfaction solver checks if a valid draw still exists for the remaining 3+ members, increments to Draw v2, and safely updates assignments—or keeps the old draw untouched if an exclusion makes it impossible."
- **Click**: **Dropout & Re-draw** next to Diana.
- **Say**: "Built with React, TypeScript, and AWS Amplify Gen 2—Cognito for email auth, AppSync & DynamoDB with owner-only read rules on assignments, and a Lambda running our tested `generateDraw` solver. Thanks for watching!"
