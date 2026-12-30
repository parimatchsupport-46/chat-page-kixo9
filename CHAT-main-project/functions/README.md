# Telegram notifications — Firebase Cloud Functions

Ye Firebase-only implementation hai. VPS, local API aur direct-browser bot token
storage use nahi hota. Firestore triggers new chat aur user messages par alerts
bhejte hain; photos `sendPhoto` aur baaki files `sendDocument` se jati hain.

## Secure setup (actual values is file me mat likhna)

Firebase CLI se project `chat-kixo9` select karein, phir interactively secrets set karein:

```bash
firebase functions:secrets:set TELEGRAM_BOT_TOKEN
firebase functions:secrets:set TELEGRAM_CHAT_ID
```

Dono values Firebase Secret Manager me jayengi. Code me `defineSecret` use hota hai
aur dono triggers ke `secrets` options me bind hote hain. Token/client bundle,
Firestore `settings`, README ya ZIP me mat daalein.

Phir functions deploy karein:

```bash
firebase deploy --only functions --project chat-kixo9
```

Local helper tests (real Telegram network call ke bina):

```bash
npm --prefix functions test
```

Agar bot token kisi chat/log me share ho chuka ho to BotFather se rotate karna
recommend kiya jata hai. Live delivery ke liye functions deploy, secrets set aur
Telegram bot ko chat ID ka member hona zaroori hai.
