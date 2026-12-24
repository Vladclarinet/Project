'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Source } from '@/lib/types';
import { confirmationLabels, formatDate } from '@/lib/utils';

const emptyForm = {
  title: '',
  archive: '',
  document_number: '',
  document_date: '',
  url: '',
  event_place: '',
  credibility: 'unverified',
  comment: '',
};

export default function SourcesManager({ personId, initialSources }: { personId: number; initialSources: Source[] }) {
  const router = useRouter();
  const [sources, setSources] = useState(initialSources);
  const [form, setForm] = useState(emptyForm);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => setSources(initialSources), [initialSources]);

  const refresh = async () => {
    const res = await fetch(`/api/sources?personId=${personId}`);
    setSources(await res.json());
    router.refresh();
  };

  const addSource = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      const res = await fetch('/api/sources', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, person_id: personId }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || 'Ошибка сохранения');
      setForm(emptyForm);
      setMessage('Источник добавлен.');
      await refresh();
    } catch (err) {
      setError(String(err));
    }
  };

  const removeSource = async (id: number) => {
    if (!confirm('Удалить источник?')) return;
    await fetch(`/api/sources/${id}`, { method: 'DELETE' });
    await refresh();
  };

  const set = (key: keyof typeof emptyForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  return (
    <div className="card">
      {sources.length === 0 ? (
        <p className="muted">Источников пока нет. Каждый факт должен иметь источник или пометку «со слов семьи».</p>
      ) : (
        <table className="table">
          <thead>
            <tr><th>Источник</th><th>Документ</th><th>Место события</th><th>Достоверность</th><th className="no-print"></th></tr>
          </thead>
          <tbody>
            {sources.map((s) => (
              <tr key={s.id}>
                <td>
                  <strong>{s.title}</strong>
                  {s.archive && <div className="small muted">{s.archive}</div>}
                  {s.url && <div className="small"><a href={s.url} target="_blank" rel="noreferrer">Ссылка на источник</a></div>}
                  {s.comment && <div className="small muted">{s.comment}</div>}
                </td>
                <td className="small">
                  {s.document_number && <div>Дело № {s.document_number}</div>}
                  {s.document_date && <div>{formatDate(s.document_date)}</div>}
                  {!s.document_number && !s.document_date && <span className="muted">Не установлено</span>}
                </td>
                <td className="small">{s.event_place || '—'}</td>
                <td><span className={`badge badge-${s.credibility}`}>{confirmationLabels[s.credibility]}</span></td>
                <td className="no-print"><button className="btn btn-danger btn-sm" onClick={() => removeSource(s.id)}>Удалить</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <details className="mt-2">
        <summary className="btn btn-green btn-sm" style={{ cursor: 'pointer', display: 'inline-block' }}>＋ Добавить источник</summary>
        <form onSubmit={addSource} className="mt-2">
          <div className="form-grid">
            <div className="field full">
              <label className="label">Название источника *</label>
              <input className="input" value={form.title} onChange={set('title')} required placeholder="Например: Метрическая книга церкви…, фонд, опись" />
            </div>
            <div className="field">
              <label className="label">Архив / база</label>
              <input className="input" value={form.archive} onChange={set('archive')} placeholder="ГАРФ, ЦГАМ, FamilySearch…" />
            </div>
            <div className="field">
              <label className="label">Номер дела / документа</label>
              <input className="input" value={form.document_number} onChange={set('document_number')} />
            </div>
            <div className="field">
              <label className="label">Дата документа</label>
              <input className="input" type="date" value={form.document_date} onChange={set('document_date')} />
            </div>
            <div className="field">
              <label className="label">Место события</label>
              <input className="input" value={form.event_place} onChange={set('event_place')} />
            </div>
            <div className="field full">
              <label className="label">Ссылка</label>
              <input className="input" type="url" value={form.url} onChange={set('url')} placeholder="https://…" />
            </div>
            <div className="field">
              <label className="label">Степень достоверности</label>
              <select className="select" value={form.credibility} onChange={set('credibility')}>
                <option value="confirmed">Подтверждено документом</option>
                <option value="family">Со слов семьи</option>
                <option value="hypothesis">Гипотеза</option>
                <option value="unverified">Требует проверки</option>
              </select>
            </div>
            <div className="field full">
              <label className="label">Комментарий исследователя</label>
              <textarea className="textarea" value={form.comment} onChange={set('comment')} />
            </div>
          </div>
          {message && <div className="notice notice-ok">{message}</div>}
          {error && <div className="notice notice-error">{error}</div>}
          <div className="form-actions">
            <button type="submit" className="btn btn-gold">Сохранить источник</button>
          </div>
        </form>
      </details>
    </div>
  );
}
