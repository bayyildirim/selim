import { useMemo } from 'react';
import { useCrmData } from '../lib/useCrmData';

export function Popup() {
  const { data } = useCrmData();

  const stats = useMemo(() => {
    if (!data) return { saved: 0, reminders: 0, contacts: 0 };
    const contacts = Object.values(data.contacts);
    return {
      contacts: contacts.length,
      saved: contacts.filter((c) => c.saved).length,
      reminders: data.reminders.filter((r) => !r.done).length,
    };
  }, [data]);

  const nextReminders = useMemo(() => {
    if (!data) return [];
    return [...data.reminders]
      .filter((r) => !r.done)
      .sort((a, b) => a.dueAt - b.dueAt)
      .slice(0, 3);
  }, [data]);

  return (
    <div className="popup">
      <header className="popup-header">
        <span className="popup-title">WhatsApp CRM</span>
      </header>

      <div className="popup-stats">
        <div className="stat">
          <div className="stat-num">{stats.contacts}</div>
          <div className="stat-label">Contacts</div>
        </div>
        <div className="stat">
          <div className="stat-num">{stats.saved}</div>
          <div className="stat-label">Saved</div>
        </div>
        <div className="stat">
          <div className="stat-num">{stats.reminders}</div>
          <div className="stat-label">Reminders</div>
        </div>
      </div>

      <div className="popup-section">
        <h3>Upcoming follow-ups</h3>
        {nextReminders.length === 0 ? (
          <p className="muted">No reminders scheduled.</p>
        ) : (
          <ul className="popup-list">
            {nextReminders.map((r) => (
              <li key={r.id}>
                <span>{r.contactName}</span>
                <span className="muted">{new Date(r.dueAt).toLocaleDateString()}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="popup-actions">
        <button
          className="btn primary"
          onClick={() => chrome.tabs.create({ url: 'https://web.whatsapp.com/' })}
        >
          Open WhatsApp Web
        </button>
        <button className="btn" onClick={() => chrome.runtime.openOptionsPage()}>
          Manage CRM
        </button>
      </div>
    </div>
  );
}
