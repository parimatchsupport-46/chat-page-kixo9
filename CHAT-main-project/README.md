# Chat project — Firebase only

> **Status:** User app (`chat-page`) direct chat kholta hai. Har guest ke liye background me auto UID banti hai. Admin app (`chat-manage-pannel`) Firebase se chats/messages read/write karta hai. VPS, local backend, profile forms aur Telegram integrations remove kar diye gaye hain.

## User panel flow

1. Page khulte hi browser session me 6-character User ID auto-create/hot hai.
2. Saved chat ho to use resume karta hai; warna Firebase me nayi guest chat auto-banti hai.
3. Seedha live chat screen khulta hai—koi details form, problem popup ya language popup nahi.
4. Chat ke footer/header me user ki auto UID dikhti hai.

## Admin panel

- Firebase Email/Password Authentication use hota hai; allowed admin UID `auth.js` aur `firestore.rules` me hai.
- Inbox me purane profile-based users ke saath direct guest users ki **auto UID** bhi dikhti hai.
- Admin chat me UID se user identify kar sakta hai; messages realtime Firestore se aate hain.

## Message reliability

- Optimistic bubble aur Firestore message ki **same ID** use hoti hai, isliye realtime snapshot duplicate bubble nahi banata.
- Send button/Enter par synchronous lock hai; double click ya do events ek hi message bhejte hain.
- Naye support messages `sent` status se aate hain; receiver kholne par read tick update hota hai.
- Saved chat resume se pehle Firebase Auth ready hota hai.

## Firebase aur security

- Firebase config dono apps ke `src/lib/config.js` me hai.
- Visitor ke liye Anonymous Authentication aur admin ke liye Email/Password Authentication chahiye.
- `firestore.rules` direct guest chat (`userUid`) aur purane profile-based chats dono ke liye validation rakhta hai.
- Rules publish/live security review ke baad hi use karein.

## Removed connections/code

- Local `dev-server`, local API fallback aur backend npm scripts.
- VPS handoff/alert APIs.
- ProfileSetup, ProblemGate, LanguageGate aur unke unused constants/components.
- Telegram watcher, settings page aur direct Telegram API module.

## Run/build

```bash
npm ci
npm run dev:user
npm run dev:admin
npm run build
npm run lint
```

Node 20.19+ use karein. `tests/firestore_rules_emulator_test.py` local Firestore emulator ke liye hai; ye real deployment test nahi hai.

## Deployment note

Is cleanup me koi commit, push ya deployment nahi ki gayi. Live Firebase Authentication, Firestore rules, direct guest chat aur admin login ko deploy se pehle verify karein.
