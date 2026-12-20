# Secret Santa, Sorted

Built for **AWS x WeMakeDevs Winter Hacks**.

Friends in different cities can run a Secret Santa gift exchange without awkward spreadsheets or spoiled surprises:
- Organizer creates an exchange with a gift budget and gets a shareable invite link.
- Members join by invite code/link and set **mutual exclusions** ("must NOT be matched with").
- A constraint-satisfaction solver generates a valid draw (no self-match, mutual exclusions respected).
- Each person privately sees **only their own** match, with a Reveal/Hide toggle for screen-sharing.
- A late dropout triggers a **safe re-draw** (or preserves the previous draw with a clear error if fewer than 3 active members remain or no valid match exists).

## Tech Stack
- **Frontend**: React + Vite + TypeScript
- **Backend (AWS Amplify Gen 2)**:
  - **Amazon Cognito** (`amplify/auth/resource.ts`): Email sign-in
  - **AWS AppSync + Amazon DynamoDB** (`amplify/data/resource.ts`): `Group`, `Member`, `Assignment` models with owner-only read auth on `Assignment`
  - **AWS Lambda** (`amplify/functions/run-draw/`): Custom `runDraw` mutation importing the pure `generateDraw` solver (`src/lib/generateDraw.ts`)

## Run Locally (Instant Demo Mode)
```bash
npm install
npm test
npm run dev
```
Click **Load 4-Friend Demo Group** on the home screen to test multi-city users, mutual exclusions, private match reveals, and late-dropout re-draws in one browser.

## Deploy Anywhere (Static Hosting)
```bash
npm run build
```
Upload `dist/` to **AWS Amplify Hosting**, **Vercel**, **Netlify**, or **Cloudflare Pages** (e.g., `npx vercel --prod` or drag-and-drop `dist/` to Netlify Drop).

## Deploy AWS Amplify Gen 2 Backend
Once your AWS profile is configured (`npx ampx configure profile`):
```bash
npx ampx sandbox
```
