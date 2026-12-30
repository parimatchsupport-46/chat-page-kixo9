/** App / brand ka naam — user popup ke liye. */
export const BRAND = {
  name: 'Help Center',
  fullName: 'Help Center',
  agentTitle: 'Help Center Support',
};

/** Support agent (dusri taraf) — user aur admin dono apps me same identity. */
export const SUPPORT = {
  name: 'Rahul Sharma',
  shortName: 'Rahul',
  initials: 'RS',
  role: 'Help Center · Support',
  tone: 1,
  online: true,
  avatar: '/support-agent.png',
};

/** Pehla popup — user apni problem chunta hai. */
export const PROBLEMS = [
  { id: 'deposit', label: 'Deposit problem' },
  { id: 'withdrawal', label: 'Withdrawal problem' },
  { id: 'account', label: 'Account problem' },
  { id: 'bonus', label: 'Bonus problem' },
  { id: 'other', label: 'Other problem' },
];

/** Doosra popup — language select karne ke liye. */
export const LANGUAGES = [
  { id: 'en', label: 'English', native: 'UK', flag: 'gb' },
  { id: 'hi', label: 'Hindi', native: 'हिन्दी', flag: 'in' },
];

export const labelOfProblem = (id) =>
  PROBLEMS.find((problem) => problem.id === id)?.label || 'Other problem';

export const labelOfLanguage = (id) =>
  LANGUAGES.find((language) => language.id === id)?.label || 'English';

export const QUICK_EMOJIS = [
  '😀','😂','🙂','😍','😊','😎','🤝','👍','🙏','👏','🔥','🎉',
  '❤️','💙','✨','✅','📦','🚚','⏰','📎','📷','💬','🌿','🙌',
];

/** Auto-generated guest UID aur popup selections ka storage keys. */
export const UID_KEY = 'helpcenter.uid.v1';
export const ONBOARD_KEY = 'helpcenter.onboard.v1';
