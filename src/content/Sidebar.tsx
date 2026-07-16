import { useEffect, useMemo, useState } from 'react';
import { useCrmData } from '../lib/useCrmData';
import {
  newId,
  removeReminder,
  upsertContact,
  upsertReminder,
} from '../lib/storage';
import { type Contact } from '../lib/types';
import { insertIntoComposer, observeActiveContact, type ActiveContact } from './wa-dom';

type Tab = 'contact' | 'replies' | 'reminders';

function emptyContact(active: ActiveContact): Contact {
  const now = Date.now();
  return {
    id: active.id,
    name: active.name,
    phone: active.phone,
    notes: '',
    labelIds: [],
    saved: false,
    createdAt: now,
    updatedAt: now,
  };
}

export function Sidebar() {
  const { data, update } = useCrmData();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<Tab>('contact');
  const [active, setActive] = useState<ActiveContact | null>(null);
  const [toast, setToast] = useState('');

  useEffect(() => observeActiveContact(setActive), []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(''), 1800);
    return () => window.clearTimeout(t);
  }, [toast]);

  const contact = useMemo(() => {
    if (!data || !active) return null;
    return data.contacts[active.id] ?? emptyContact(active);
  }, [data, active]);

  const savedContacts = useMemo(
    () => (data ? Object.values(data.contacts).filter((c) => c.saved) : []),
    [data],
  );

  const upcomingReminders = useMemo(() => {
    if (!data) return [];
    return [...data.reminders]
      .filter((r) => !r.done)
      .sort((a, b) => a.dueAt - b.dueAt);
  }, [data]);

  function persistContact(next: Contact) {
    update((prev) => upsertContact(prev, { ...next, updatedAt: Date.now() }));
  }

  function toggleLabel(labelId: string) {
    if (!contact) return;
    const has = contact.labelIds.includes(labelId);
    persistContact({
      ...contact,
      labelIds: has
        ? contact.labelIds.filter((l) => l !== labelId)
        : [...contact.labelIds, labelId],
    });
  }

  function insertReply(text: string) {
    const ok = insertIntoComposer(text);
    setToast(ok ? 'Inserted into chat' : 'Open a chat first');
  }

  function addReminder(offsetHours: number) {
    if (!contact) return;
    persistContact({ ...contact, saved: true });
    update((prev) =>
      upsertReminder(prev, {
        id: newId('rem'),
        contactId: contact.id,
        contactName: contact.name,
        note: `Follow up with ${contact.name}`,
        dueAt: Date.now() + offsetHours * 3600_000,
        done: false,
        createdAt: Date.now(),
      }),
    );
    setToast('Reminder set');
  }

  const labels = data?.labels ?? [];
  const quickReplies = data?.quickReplies ?? [];

  return (
    <>
      <button
        className={`wa-crm-fab ${open ? 'is-open' : ''}`}
        onClick={() => setOpen((v) => !v)}
        title="WhatsApp CRM"
      >
        {open ? '✕' : 'CRM'}
      </button>

      <aside className={`wa-crm-panel ${open ? 'is-open' : ''}`}>
        <header className="wa-crm-header">
          <span className="wa-crm-logo">WhatsApp CRM</span>
          <button
            className="wa-crm-link"
            onClick={() => chrome.runtime.openOptionsPage()}
          >
            Open CRM
          </button>
        </header>

        <nav className="wa-crm-tabs">
          <button
            className={tab === 'contact' ? 'active' : ''}
            onClick={() => setTab('contact')}
          >
            Contact
          </button>
          <button
            className={tab === 'replies' ? 'active' : ''}
            onClick={() => setTab('replies')}
          >
            Quick replies
          </button>
          <button
            className={tab === 'reminders' ? 'active' : ''}
            onClick={() => setTab('reminders')}
          >
            Reminders
          </button>
        </nav>

        <div className="wa-crm-body">
          {tab === 'contact' && (
            <section>
              {!contact ? (
                <p className="wa-crm-empty">Open a chat to see contact details.</p>
              ) : (
                <>
                  <div className="wa-crm-contact">
                    <div className="wa-crm-avatar">
                      {contact.name.slice(0, 1).toUpperCase()}
                    </div>
                    <div>
                      <div className="wa-crm-name">{contact.name}</div>
                      {contact.phone && (
                        <div className="wa-crm-phone">{contact.phone}</div>
                      )}
                    </div>
                  </div>

                  <div className="wa-crm-field">
                    <label>Labels</label>
                    <div className="wa-crm-labels">
                      {labels.map((label) => {
                        const on = contact.labelIds.includes(label.id);
                        return (
                          <button
                            key={label.id}
                            className={`wa-crm-chip ${on ? 'on' : ''}`}
                            style={
                              on
                                ? { background: label.color, borderColor: label.color }
                                : { borderColor: label.color, color: label.color }
                            }
                            onClick={() => toggleLabel(label.id)}
                          >
                            {label.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="wa-crm-field">
                    <label htmlFor="wa-crm-notes">Notes</label>
                    <textarea
                      id="wa-crm-notes"
                      value={contact.notes}
                      placeholder="Add private notes about this contact…"
                      onChange={(e) =>
                        persistContact({ ...contact, notes: e.target.value })
                      }
                    />
                  </div>

                  <div className="wa-crm-actions">
                    <button
                      className="wa-crm-btn primary"
                      onClick={() =>
                        persistContact({ ...contact, saved: !contact.saved })
                      }
                    >
                      {contact.saved ? '★ Saved' : '☆ Save contact'}
                    </button>
                  </div>
                </>
              )}
            </section>
          )}

          {tab === 'replies' && (
            <section>
              {quickReplies.length === 0 ? (
                <p className="wa-crm-empty">No quick replies yet. Add them in CRM settings.</p>
              ) : (
                <ul className="wa-crm-list">
                  {quickReplies.map((qr) => (
                    <li key={qr.id}>
                      <button
                        className="wa-crm-reply"
                        onClick={() => insertReply(qr.text)}
                        title={qr.text}
                      >
                        <span className="wa-crm-reply-title">{qr.title}</span>
                        <span className="wa-crm-reply-text">{qr.text}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {tab === 'reminders' && (
            <section>
              <div className="wa-crm-field">
                <label>Add a follow-up{contact ? ` for ${contact.name}` : ''}</label>
                <div className="wa-crm-reminder-actions">
                  <button disabled={!contact} onClick={() => addReminder(1)}>
                    +1h
                  </button>
                  <button disabled={!contact} onClick={() => addReminder(24)}>
                    Tomorrow
                  </button>
                  <button disabled={!contact} onClick={() => addReminder(24 * 7)}>
                    Next week
                  </button>
                </div>
              </div>

              {upcomingReminders.length === 0 ? (
                <p className="wa-crm-empty">No reminders yet.</p>
              ) : (
                <ul className="wa-crm-list">
                  {upcomingReminders.map((r) => (
                    <li key={r.id} className="wa-crm-reminder">
                      <div>
                        <div className="wa-crm-reply-title">{r.contactName}</div>
                        <div className="wa-crm-reply-text">
                          {new Date(r.dueAt).toLocaleString()}
                        </div>
                      </div>
                      <button
                        className="wa-crm-btn"
                        onClick={() => update((prev) => removeReminder(prev, r.id))}
                      >
                        Done
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </div>

        <footer className="wa-crm-footer">
          {savedContacts.length} saved contact{savedContacts.length === 1 ? '' : 's'}
        </footer>

        {toast && <div className="wa-crm-toast">{toast}</div>}
      </aside>
    </>
  );
}
