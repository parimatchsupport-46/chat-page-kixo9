# Chat project — Firebase only

> **Status:** User app (`chat-page`) aur admin app (`chat-manage-pannel`) Firebase `chat-kixo9` use karte hain. Local mock backend, local API fallback, VPS handoff aur VPS chat-alert queue remove kar diye gaye hain. User panel ke Problem aur Language popups rahe hain.

## Apps

- `chat-page/`: visitor/user React + Vite app.
- `chat-manage-pannel/`: admin/manager React + Vite app.
- Firebase/Firestore: chats, messages, attachments aur admin settings.

## User panel flow

1. Browser session me 6-character User ID banata/yaad rakhta hai.
2. Pehle se saved profile ya saved chat ho to use reuse/resume karta hai.
3. Naya chat ke liye **ProblemGate** popup problem select karne ko kehta hai.
4. Chat banne ke baad **LanguageGate** popup English/Hindi select karne ko kehta hai.
5. Uske baad live chat screen khulta hai; Firestore se messages realtime update hote hain.

**Profile limitation:** VPS handoff remove hone ke baad fresh browser ke paas naya profile ka source nahi hai. Purane saved profiles reuse ho sakte hain, lekin naya chat ke liye valid profile zaroori hai. Is cleanup me koi fake/default user profile nahi banaya gaya.

## Firebase aur security

- Firebase config dono apps ke `src/lib/config.js` me hai.
- Visitor chat ke liye Anonymous Authentication aur admin ke liye Email/Password Authentication chahiye.
- Admin allow-list `chat-manage-pannel/src/lib/auth.js` aur `firestore.rules` me hai.
- `firestore.rules` publish/live security review ke baad hi use karein.

## Removed backend pieces

- `dev-server/` local mock backend.
- `start-all.sh` aur local backend npm scripts.
- Dono apps ke `localApi.js` fallback.
- VPS `/api/chat-handoff/claim` aur `/api/external-chat-alerts` integrations.
- User app ka unused client-side Telegram module.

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

Is cleanup me koi commit, push ya deployment nahi ki gayi. Live Firebase Authentication, Firestore rules, existing saved chats aur admin login ko deploy se pehle verify karein. VPS handoff/alert delivery is cleanup ka hissa nahi rahi.
