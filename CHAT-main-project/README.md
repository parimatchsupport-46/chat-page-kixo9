# Chat project — Firebase apps + secure Telegram alerts

> **Status:** User app (`chat-page`) auto UID ke saath direct chat kholta hai; Problem aur Language ke 2 popups bhi hain. Admin app (`chat-manage-pannel`) Firebase se chats/messages read/write karta hai. VPS, local backend aur profile forms remove kar diye gaye hain. Telegram alerts secure Firebase Cloud Functions se add kiye gaye hain.

## User panel flow

1. Page khulte hi browser session me 6-character User ID auto-create/hoti hai.
2. Pehla **Problem popup** khulta hai; user apni problem select karta hai.
3. Saved chat ho to resume hota hai; warna Firebase me nayi guest chat background me auto-banti hai. Problem selection chat me message banata hai.
4. Doosra **Language popup** khulta hai; language selection bhi chat me message banata hai.
5. Uske baad normal live chat screen khulta hai. Chat ke footer/header me user ki auto UID dikhti hai.

## Admin panel

- Firebase Email/Password Authentication use hota hai; allowed admin UID `auth.js` aur `firestore.rules` me hai.
- Inbox me purane profile-based users ke saath direct guest users ki **auto UID** bhi dikhti hai.
- Admin chat me UID se user identify kar sakta hai; messages realtime Firestore se aate hain.

## Telegram notifications

- `functions/` me Firebase Cloud Functions hai: new chat, normal user messages, photos aur documents ke alerts.
- Problem/language onboarding messages Telegram spam na ban sake isliye skip hote hain; support replies ko apne Telegram par repeat nahi kiya jata.
- Bot token aur chat ID **sirf Firebase Secret Manager environment secrets** se padhe jate hain: `TELEGRAM_BOT_TOKEN` aur `TELEGRAM_CHAT_ID`.
- Actual credentials code, client bundle, Firestore `settings`, README ya ZIP me hardcode/store nahi kiye gaye hain.
- Secure setup aur deployment commands `functions/README.md` me hain:

```bash
firebase functions:secrets:set TELEGRAM_BOT_TOKEN
firebase functions:secrets:set TELEGRAM_CHAT_ID
firebase deploy --only functions --project chat-kixo9
```

- Live delivery ke liye secrets set, functions deploy aur Telegram bot ko chat ID ka member hona zaroori hai. Mainne real Telegram send/live deployment test nahi kiya.

## Message reliability

- Optimistic bubble aur Firestore message ki **same ID** use hoti hai, isliye realtime snapshot duplicate bubble nahi banata.
- Send button/Enter par synchronous lock hai; double click ya do events ek hi message bhejte hain.
- Naye support messages `sent` status se aate hain; receiver kholne par read tick update hota hai.
- Saved chat resume se pehle Firebase Auth ready hota hai.

## Firebase aur security

- Firebase config dono apps ke `src/lib/config.js` me hai.
- Visitor ke liye Anonymous Authentication aur admin ke liye Email/Password Authentication chahiye.
- `firestore.rules` direct guest chat (`userUid`) aur purane profile-based chats dono ke liye validation rakhta hai.
- `telegramNotifications` collection clients ke liye explicitly denied hai; sirf Cloud Functions Admin SDK use kar sakta hai.
- Rules publish/live security review ke baad hi use karein.

## Removed connections/code

- Local `dev-server`, local API fallback aur backend npm scripts.
- VPS handoff/alert APIs.
- ProfileSetup aur uske unused profile constants/components. (User ke latest request par ProblemGate aur LanguageGate wapas add kiye gaye hain.)
- Purane direct-browser Telegram watcher/settings modules use nahi hote; unki secure replacement `functions/` me hai.

## Run/build/test

```bash
npm ci
npm run dev:user
npm run dev:admin
npm run build
npm run lint
npm run functions:test
```

Node 20.19+ use karein. `tests/firestore_rules_emulator_test.py` local Firestore emulator ke liye hai; ye real deployment test nahi hai.

## Deployment note

Is cleanup me koi commit, push ya deployment nahi ki gayi. Live Firebase Authentication, Firestore rules, functions secrets/deployment, direct guest chat, Telegram delivery aur admin login ko deploy se pehle verify karein.
