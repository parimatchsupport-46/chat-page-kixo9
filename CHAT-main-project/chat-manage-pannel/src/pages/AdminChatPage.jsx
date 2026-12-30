import { useEffect, useState } from 'react';
import { Copy, LogOut, Mail, Prohibition, Trash, User } from 'iconoir-react';
import ChatScreen from '../components/ChatScreen.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import { useToast } from '../components/Toast.jsx';
import { useChatSession } from '../hooks/useChatSession.js';
import { api, MAX_BYTES } from '../lib/api.js';
import { contactLine, firstNameOf, formatIndianMobile, initialsOf, isRealMobile, toneOf, projectLabel } from '../lib/people.js';
import { navigate } from '../hooks/useHashRoute.js';

/** ADMIN — ek user ke saath chat. User ki messages par sirf copy/reply. */
export default function AdminChatPage({ chatId, admin, onLogout }) {
  const notify = useToast();
  const { chat, messages, send, edit, remove, markRead } = useChatSession(chatId);

  // admin ne chat kholi → user ke messages read
  useEffect(() => {
    if (messages.some((m) => m.from === 'user' && m.status !== 'read')) {
      markRead('support');
    }
  }, [messages, markRead]);

  const [confirm, setConfirm] = useState(null); // 'delete' | 'block' | 'unblock'
  const [working, setWorking] = useState(false);
  const blocked = Boolean(chat?.blocked);

  const doDelete = async () => {
    setWorking(true);
    try {
      await api.deleteChat(chatId);
      notify('User deleted');
      navigate('/');
    } catch (err) {
      notify(err?.message || 'Delete nahi hua', 'warn');
    } finally {
      setWorking(false);
      setConfirm(null);
    }
  };

  const doBlock = async () => {
    const next = !blocked;
    setWorking(true);
    try {
      await api.blockChat(chatId, next);
      notify(next ? 'User blocked' : 'User unblocked');
    } catch (err) {
      notify(err?.message || 'Block nahi hua', 'warn');
    } finally {
      setWorking(false);
      setConfirm(null);
    }
  };

  const profile = chat?.profile;
  const userUid = chat?.userUid || '';
  const displayName = profile?.name || (userUid ? `User ${userUid}` : 'User');
  const peer = {
    name: chat ? displayName : 'Loading…',
    shortName: profile ? firstNameOf(profile.name) : userUid ? `ID ${userUid}` : 'User',
    initials: initialsOf(profile?.name || 'Guest'),
    tone: toneOf(profile?.mobile || userUid || chatId),
    online: false,
    subtitle: chat
      ? profile
        ? `${projectLabel(profile.project)} · ${contactLine(profile)}`
        : `User ID: ${userUid || chat.ownerUid || ''}`
      : 'Connecting…',
    highlightSubtitle: false,
  };

  const copy = async (value, label) => {
    try {
      await navigator.clipboard.writeText(value);
      notify(`${label} copied`);
    } catch {
      notify(value);
    }
  };

  return (
    <>
      <ChatScreen
      messages={messages}
      chatId={chatId}
      meRole="support"
      peer={peer}
      maxBytes={MAX_BYTES}
      onSend={({ text, attachments, replyTo }) =>
        send({ from: 'support', text, attachments, replyTo })
      }
      onEdit={(messageId, text) => edit(messageId, text)}
      onDelete={(messageId) => remove(messageId)}
      onBack={() => navigate('/')}
      closed={blocked}
      closedText="This user is blocked — unblock karke reply bhejo." 
      infoSheet={{
        title: chat ? displayName : 'User',
        subtitle: chat
          ? profile
            ? `${projectLabel(profile.project)} · ${contactLine(profile)}`
            : `User ID: ${userUid || chat.ownerUid || ''}`
          : 'Details load ho rahi hain…',
        actions: [
          ...(profile && isRealMobile(profile.mobile)
            ? [
                {
                  key: 'copy-mobile',
                  label: 'Copy mobile number',
                  icon: <Copy width={20} height={20} strokeWidth={1.9} color="#5AC8FA" />,
                  onClick: () => copy(formatIndianMobile(profile.mobile), 'Mobile number'),
                },
              ]
            : []),
          ...(profile?.email
            ? [
                {
                  key: 'copy-email',
                  label: 'Copy email id',
                  icon: <Mail width={20} height={20} strokeWidth={1.9} color="#007AFF" />,
                  onClick: () => copy(profile.email, 'Email id'),
                },
              ]
            : []),
          {
            key: 'profile',
            label: 'View user details',
            icon: <User width={20} height={20} strokeWidth={1.9} color="#8E8E93" />,
            onClick: () =>
              notify(
                profile
                  ? `${profile.name} · ${contactLine(profile)}`
                  : userUid
                    ? `User ID: ${userUid}`
                    : 'User details unavailable',
              ),
          },
          {
            key: 'block',
            label: blocked ? 'Unblock this user' : 'Block this user',
            tone: blocked ? undefined : 'danger',
            icon: (
              <Prohibition
                width={20}
                height={20}
                strokeWidth={1.9}
                color={blocked ? '#34C759' : '#FF9500'}
              />
            ),
            onClick: () => setConfirm(blocked ? 'unblock' : 'block'),
          },
          {
            key: 'delete',
            label: 'Delete user',
            tone: 'danger',
            icon: <Trash width={20} height={20} strokeWidth={1.9} color="#FF3B30" />,
            onClick: () => setConfirm('delete'),
          },
          {
            key: 'logout',
            label: `Log out${admin?.email ? ` (${admin.email})` : ''}`,
            tone: 'danger',
            icon: <LogOut width={20} height={20} strokeWidth={1.9} color="#FF3B30" />,
            onClick: () => onLogout?.(),
          },
        ],
      }}
      footnote={
        <>
          <span>Firebase</span>
          <span>·</span>
          <button type="button" className="footnote-link" onClick={() => navigate('/')}>
            Back to inbox →
          </button>
        </>
      }
      />

      <ConfirmDialog
        open={confirm === 'delete'}
        title="Delete this user?"
        message={`${profile?.name || userUid || 'This user'} aur uski saari messages hamesha ke liye delete ho jayengi. Ye undo nahi hoga.`}
        confirmLabel={working ? 'Deleting…' : 'Delete'}
        onClose={() => setConfirm(null)}
        onConfirm={doDelete}
      />

      <ConfirmDialog
        open={confirm === 'block'}
        title="Block this user?"
        message="Blocked user na message bhej payega na naya chat khol payega. Aap baad me unblock kar sakte hain."
        confirmLabel={working ? 'Blocking…' : 'Block'}
        onClose={() => setConfirm(null)}
        onConfirm={doBlock}
      />

      <ConfirmDialog
        open={confirm === 'unblock'}
        title="Unblock this user?"
        message="Unblock karne ke baad user dobara message bhej payega."
        confirmLabel={working ? 'Unblocking…' : 'Unblock'}
        danger={false}
        onClose={() => setConfirm(null)}
        onConfirm={doBlock}
      />
    </>
  );
}
