# Integration status

- Firebase project `chat-kixo9` dono apps me config kiya gaya hai.
- User panel details form ke bina direct chat kholta hai; auto UID background me banti hai. Latest explicit request par **Problem aur Language ke 2 popups wapas add** kiye gaye hain.
- Nayi guest chats Firebase me `userUid` ke saath banti hain; saved chats resume ho sakte hain.
- Admin inbox/chat me auto UID display/search add kiya gaya hai.
- Local backend, VPS handoff/alerts, profile form components remove kar diye gaye hain; requested Problem/Language popups retain kiye gaye hain.
- **Telegram notifications secure Firebase Cloud Functions me add kiye gaye hain** (`functions/`): new user, normal user messages, photos/documents. VPS/direct-browser token storage use nahi hoga.
- Bot token/chat ID sirf `TELEGRAM_BOT_TOKEN` aur `TELEGRAM_CHAT_ID` Firebase secrets se runtime me padhe jayenge; actual values code/ZIP me store nahi ki gayi hain.
- Firestore rules me direct guest validation aur client-denied `telegramNotifications` state add ki gayi hai; emulator ke **26 checks pass** hue hain.
- Message send flow fix kiya gaya hai: optimistic aur saved message ki same ID, snapshot/promise race me duplicate bubble nahi, aur double click/Enter par ek hi send.
- Sender/receiver simulation, popup flow aur reverse-timing smoke tests pass hue hain; Functions helper ke **4 tests pass** hue hain.
- Dono apps ke builds/lint pass hain (warnings only). Functions syntax/import checks pass hain.
- Actual Telegram secrets set, Functions deployment, live Telegram delivery aur apps redeployment abhi baaki hain; assistant ne commit, push ya deployment nahi ki.
