import { useMemo, useState } from 'react';
import { useCrmData } from '../lib/useCrmData';
import {
  newId,
  removeLabel,
  removeQuickReply,
  removeReminder,
  upsertContact,
  upsertLabel,
  upsertQuickReply,
  upsertReminder,
} from '../lib/storage';
import { type CrmData } from '../lib/types';

type Tab = 'contacts' | 'replies' | 'labels' | 'reminders';

const COLORS = ['#2196f3', '#4caf50', '#ff9800', '#9c27b0', '#607d8b', '#e91e63', '#009688'];

export function Options() {
  const { data, update } = useCrmData();
  const [tab, setTab] = useState<Tab>('contacts');

  if (!data) {
    return <div className="options-loading">Loading…</div>;
  }

  return (
    <div className="options">
      <header className="options-header">
        <span className="popup-title">WhatsApp CRM</span>
        <nav className="options-nav">
          <button className={tab === 'contacts' ? 'active' : ''} onClick={() => setTab('contacts')}>
            Contacts
          </button>
          <button className={tab === 'replies' ? 'active' : ''} onClick={() => setTab('replies')}>
            Quick replies
          </button>
          <button className={tab === 'labels' ? 'active' : ''} onClick={() => setTab('labels')}>
            Labels
          </button>
          <button className={tab === 'reminders' ? 'active' : ''} onClick={() => setTab('reminders')}>
            Reminders
          </button>
        </nav>
      </header>

      <main className="options-body">
        {tab === 'contacts' && <ContactsTab data={data} update={update} />}
        {tab === 'replies' && <RepliesTab data={data} update={update} />}
        {tab === 'labels' && <LabelsTab data={data} update={update} />}
        {tab === 'reminders' && <RemindersTab data={data} update={update} />}
      </main>
    </div>
  );
}

interface TabProps {
  data: CrmData;
  update: (updater: (prev: CrmData) => CrmData) => void;
}

function ContactsTab({ data, update }: TabProps) {
  const [query, setQuery] = useState('');
  const [labelFilter, setLabelFilter] = useState('');

  const contacts = useMemo(() => {
    const list = Object.values(data.contacts).sort((a, b) => b.updatedAt - a.updatedAt);
    return list.filter((c) => {
      const matchesQuery =
        !query ||
        c.name.toLowerCase().includes(query.toLowerCase()) ||
        c.notes.toLowerCase().includes(query.toLowerCase());
      const matchesLabel = !labelFilter || c.labelIds.includes(labelFilter);
      return matchesQuery && matchesLabel;
    });
  }, [data.contacts, query, labelFilter]);

  const labelById = useMemo(
    () => Object.fromEntries(data.labels.map((l) => [l.id, l])),
    [data.labels],
  );

  return (
    <section>
      <div className="toolbar">
        <input
          className="input"
          placeholder="Search contacts or notes…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select
          className="input"
          value={labelFilter}
          onChange={(e) => setLabelFilter(e.target.value)}
        >
          <option value="">All labels</option>
          {data.labels.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </select>
      </div>

      {contacts.length === 0 ? (
        <p className="muted">No contacts yet. Open a chat in WhatsApp Web and add notes.</p>
      ) : (
        <div className="cards">
          {contacts.map((c) => (
            <div key={c.id} className="card">
              <div className="card-head">
                <div className="avatar">{c.name.slice(0, 1).toUpperCase()}</div>
                <div>
                  <div className="card-title">{c.name}</div>
                  {c.phone && <div className="muted small">{c.phone}</div>}
                </div>
                <button
                  className="star"
                  title={c.saved ? 'Saved' : 'Save'}
                  onClick={() =>
                    update((prev) =>
                      upsertContact(prev, { ...c, saved: !c.saved, updatedAt: Date.now() }),
                    )
                  }
                >
                  {c.saved ? '★' : '☆'}
                </button>
              </div>
              {c.labelIds.length > 0 && (
                <div className="chips">
                  {c.labelIds.map((id) => {
                    const label = labelById[id];
                    if (!label) return null;
                    return (
                      <span key={id} className="chip" style={{ background: label.color }}>
                        {label.name}
                      </span>
                    );
                  })}
                </div>
              )}
              {c.notes && <p className="notes">{c.notes}</p>}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function RepliesTab({ data, update }: TabProps) {
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');

  function add() {
    if (!title.trim() || !text.trim()) return;
    update((prev) =>
      upsertQuickReply(prev, { id: newId('qr'), title: title.trim(), text: text.trim() }),
    );
    setTitle('');
    setText('');
  }

  return (
    <section>
      <div className="form">
        <input
          className="input"
          placeholder="Title (e.g. Pricing)"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <textarea
          className="input"
          placeholder="Message text…"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <button className="btn primary" onClick={add}>
          Add quick reply
        </button>
      </div>

      <div className="cards">
        {data.quickReplies.map((qr) => (
          <div key={qr.id} className="card">
            <div className="card-head">
              <div className="card-title">{qr.title}</div>
              <button className="star" onClick={() => update((prev) => removeQuickReply(prev, qr.id))}>
                ✕
              </button>
            </div>
            <p className="notes">{qr.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function LabelsTab({ data, update }: TabProps) {
  const [name, setName] = useState('');
  const [color, setColor] = useState(COLORS[0]);

  function add() {
    if (!name.trim()) return;
    update((prev) => upsertLabel(prev, { id: newId('label'), name: name.trim(), color }));
    setName('');
  }

  return (
    <section>
      <div className="form">
        <input
          className="input"
          placeholder="Label name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <div className="color-row">
          {COLORS.map((c) => (
            <button
              key={c}
              className={`swatch ${c === color ? 'on' : ''}`}
              style={{ background: c }}
              onClick={() => setColor(c)}
            />
          ))}
        </div>
        <button className="btn primary" onClick={add}>
          Add label
        </button>
      </div>

      <div className="chips big">
        {data.labels.map((l) => (
          <span key={l.id} className="chip removable" style={{ background: l.color }}>
            {l.name}
            <button onClick={() => update((prev) => removeLabel(prev, l.id))}>✕</button>
          </span>
        ))}
      </div>
    </section>
  );
}

function RemindersTab({ data, update }: TabProps) {
  const reminders = useMemo(
    () => [...data.reminders].sort((a, b) => a.dueAt - b.dueAt),
    [data.reminders],
  );

  return (
    <section>
      {reminders.length === 0 ? (
        <p className="muted">No reminders yet.</p>
      ) : (
        <div className="cards">
          {reminders.map((r) => (
            <div key={r.id} className={`card ${r.done ? 'done' : ''}`}>
              <div className="card-head">
                <div>
                  <div className="card-title">{r.contactName}</div>
                  <div className="muted small">{new Date(r.dueAt).toLocaleString()}</div>
                </div>
                <button className="star" onClick={() => update((prev) => removeReminder(prev, r.id))}>
                  ✕
                </button>
              </div>
              <p className="notes">{r.note}</p>
              {!r.done && (
                <button
                  className="btn"
                  onClick={() =>
                    update((prev) => upsertReminder(prev, { ...r, done: true }))
                  }
                >
                  Mark done
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
