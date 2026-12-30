import { useState } from 'react';
import { ArrowRight, Lock, Mail, Phone, User, WarningTriangle } from 'iconoir-react';

const PROJECTS = [
  { id: 'parimatch', label: 'Parimatch' },
  { id: 'starkbet', label: 'StarkBet' },
  { id: 'crorebet', label: 'Crorebet' },
];

const cleanMobile = (value) => {
  const digits = String(value).replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  return digits;
};

const validName = (value) => value.trim().length >= 2;
const validMobile = (value) => /^[6-9]\d{9}$/.test(cleanMobile(value));
const validEmail = (value) => !value.trim() || /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(value.trim());
const validProject = (value) => PROJECTS.some((project) => project.id === value);

/** Local profile setup — VPS handoff ke bina fresh user ke liye. */
export default function ProfileSetup({ initial, onSave, saving = false, serverError = '' }) {
  const [name, setName] = useState(initial?.name || '');
  const [mobile, setMobile] = useState(initial?.mobile || '');
  const [email, setEmail] = useState(initial?.email || '');
  const [project, setProject] = useState(initial?.project || '');
  const [touched, setTouched] = useState({});
  const [busy, setBusy] = useState(false);

  const errors = {
    name: validName(name) ? '' : 'Please enter your full name',
    mobile: validMobile(mobile) ? '' : '10 digit mobile number chahiye',
    email: validEmail(email) ? '' : 'Valid email id daalo',
    project: validProject(project) ? '' : 'Please select a project',
  };
  const isValid = !errors.name && !errors.mobile && !errors.email && !errors.project;
  const isBusy = busy || saving;

  const submit = async (event) => {
    event.preventDefault();
    setTouched({ name: true, mobile: true, email: true, project: true });
    if (!isValid || isBusy) return;
    setBusy(true);
    try {
      await onSave({
        name: name.trim(),
        mobile: cleanMobile(mobile),
        email: email.trim().toLowerCase(),
        project,
      });
    } catch {
      // Parent serverError prop se error dikhata hai.
    } finally {
      setBusy(false);
    }
  };

  const fieldError = (key) => (touched[key] ? errors[key] : '');
  const touch = (key) => setTouched((current) => ({ ...current, [key]: true }));

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <aside className="auth-brand">
          <img
            src="/support-agent.png"
            alt="Help Center"
            className="brand-mark auth-brand-mark"
            style={{ width: 66, height: 66, borderRadius: '50%' }}
          />
          <h1 className="auth-name">Help Center</h1>
        </aside>

        <section className="auth-panel">
          <form className="profile-form" onSubmit={submit} noValidate>
            <label className="field">
              <span className="field-label">Full name</span>
              <span className={`field-box${fieldError('name') ? ' is-error' : ''}`}>
                <User width={18} height={18} strokeWidth={1.9} color="#8E8E93" />
                <input
                  type="text"
                  value={name}
                  autoComplete="name"
                  placeholder="Your name"
                  onChange={(event) => setName(event.target.value)}
                  onBlur={() => touch('name')}
                />
              </span>
              {fieldError('name') && <span className="field-error">{fieldError('name')}</span>}
            </label>

            <label className="field">
              <span className="field-label">Mobile number</span>
              <span className={`field-box${fieldError('mobile') ? ' is-error' : ''}`}>
                <Phone width={18} height={18} strokeWidth={1.9} color="#8E8E93" />
                <span className="field-prefix">+91</span>
                <input
                  type="tel"
                  inputMode="numeric"
                  value={mobile}
                  autoComplete="tel"
                  placeholder="98765 43210"
                  maxLength={14}
                  onChange={(event) => setMobile(event.target.value)}
                  onBlur={() => touch('mobile')}
                />
              </span>
              {fieldError('mobile') && <span className="field-error">{fieldError('mobile')}</span>}
            </label>

            <label className="field">
              <span className="field-label">Email id (optional)</span>
              <span className={`field-box${fieldError('email') ? ' is-error' : ''}`}>
                <Mail width={18} height={18} strokeWidth={1.9} color="#8E8E93" />
                <input
                  type="email"
                  value={email}
                  autoComplete="email"
                  inputMode="email"
                  placeholder="you@example.com"
                  onChange={(event) => setEmail(event.target.value)}
                  onBlur={() => touch('email')}
                />
              </span>
              {fieldError('email') && <span className="field-error">{fieldError('email')}</span>}
            </label>

            <label className="field">
              <span className="field-label">Project</span>
              <span className={`field-box${fieldError('project') ? ' is-error' : ''}`}>
                <select
                  value={project}
                  onChange={(event) => setProject(event.target.value)}
                  onBlur={() => touch('project')}
                  aria-label="Select project"
                >
                  <option value="" disabled>Select project</option>
                  {PROJECTS.map((item) => (
                    <option key={item.id} value={item.id}>{item.label}</option>
                  ))}
                </select>
              </span>
              {fieldError('project') && <span className="field-error">{fieldError('project')}</span>}
            </label>

            {serverError && (
              <div className="profile-alert">
                <WarningTriangle width={16} height={16} strokeWidth={2} color="#FF3B30" />
                <span>{serverError}</span>
              </div>
            )}

            <button
              type="submit"
              className={`primary-btn${isValid ? ' is-ready' : ''}`}
              disabled={!isValid || isBusy}
            >
              <span>{isBusy ? 'Saving…' : 'Continue to chat'}</span>
              <ArrowRight width={18} height={18} strokeWidth={2.2} color="#ffffff" />
            </button>
          </form>

          <p className="profile-note">
            <Lock width={13} height={13} strokeWidth={2.1} color="#8E8E93" />
            <span>Details browser session me save hongi — VPS handoff ki zaroorat nahi.</span>
          </p>
        </section>
      </div>
    </div>
  );
}
