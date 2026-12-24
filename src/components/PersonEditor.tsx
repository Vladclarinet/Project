'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Person } from '@/lib/types';
import { fullName, confirmationLabels } from '@/lib/utils';

interface Props {
  person: Person;
  allPersons: Person[];
  initialParents: number[];
  initialChildren: number[];
  initialSpouses: number[];
}

type TextFieldKey = 'first_name' | 'patronymic' | 'last_name' | 'birth_date' | 'birth_place' | 'death_date' | 'death_place' | 'occupation';

const textFields: { key: TextFieldKey; label: string; type?: string }[] = [
  { key: 'first_name', label: 'Имя' },
  { key: 'patronymic', label: 'Отчество' },
  { key: 'last_name', label: 'Фамилия' },
  { key: 'birth_date', label: 'Дата рождения', type: 'date' },
  { key: 'birth_place', label: 'Место рождения' },
  { key: 'death_date', label: 'Дата смерти', type: 'date' },
  { key: 'death_place', label: 'Место смерти' },
  { key: 'occupation', label: 'Профессия' },
];

export default function PersonEditor({ person, allPersons, initialParents, initialChildren, initialSpouses }: Props) {
  const router = useRouter();
  const [form, setForm] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [selectedParent, setSelectedParent] = useState('');
  const [selectedChild, setSelectedChild] = useState('');
  const [selectedSpouse, setSelectedSpouse] = useState('');

  useEffect(() => {
    const next: Record<string, string> = {};
    for (const f of textFields) next[f.key] = person[f.key] || '';
    next.sex = person.sex;
    next.confirmation = person.confirmation;
    next.biography = person.biography || '';
    next.notes = person.notes || '';
    setForm(next);
  }, [person]);

  const nameById = new Map<number, string>([[person.id, fullName(person)]]);
  for (const p of allPersons) nameById.set(p.id, fullName(p));

  const set = (key: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      const res = await fetch(`/api/persons/${person.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || 'Ошибка сохранения');
      setMessage('Изменения сохранены.');
      router.refresh();
    } catch (err) {
      setError(String(err));
    }
  };

  const uploadPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch('/api/upload', { method: 'POST', body: fd });
    const body = await res.json();
    if (!res.ok) {
      setError(body.error || 'Ошибка загрузки');
      return;
    }
    await fetch(`/api/persons/${person.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ photo_file: body.file }),
    });
    router.refresh();
  };

  const convertPlaceholder = async () => {
    await fetch(`/api/persons/${person.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_placeholder: 0, confirmation: 'family' }),
    });
    router.refresh();
  };

  const removePerson = async () => {
    if (!confirm(`Удалить запись «${fullName(person)}»? Связи и источники также будут удалены.`)) return;
    await fetch(`/api/persons/${person.id}`, { method: 'DELETE' });
    router.push('/tree');
    router.refresh();
  };

  const addLink = async (type: 'parent_child' | 'spouse', otherId: number, setter: (v: string) => void) => {
    setError('');
    const body = type === 'parent_child'
      ? { type, parentId: otherId, childId: person.id }
      : { type, personA: person.id, personB: otherId };
    const res = await fetch('/api/relationships', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const b = await res.json();
      setError(b.error || 'Ошибка связи');
      return;
    }
    setter('');
    router.refresh();
  };

  const addChildLink = async () => {
    if (!selectedChild) return;
    const res = await fetch('/api/relationships', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'parent_child', parentId: person.id, childId: Number(selectedChild) }),
    });
    if (!res.ok) {
      const b = await res.json();
      setError(b.error || 'Ошибка связи');
      return;
    }
    setSelectedChild('');
    router.refresh();
  };

  const removeLink = async (type: 'parent_child' | 'spouse', otherId: number, asParent: boolean) => {
    const body = type === 'parent_child'
      ? asParent
        ? { type, parentId: otherId, childId: person.id }
        : { type, parentId: person.id, childId: otherId }
      : { type, personA: person.id, personB: otherId };
    await fetch('/api/relationships', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    router.refresh();
  };

  const linkGroup = (
    title: string,
    ids: number[],
    selected: string,
    setSelected: (v: string) => void,
    onAdd: () => void,
    addLabel: string,
    asParent: boolean,
    type: 'parent_child' | 'spouse',
  ) => (
    <div className="field">
      <label className="label">{title}</label>
      {ids.length > 0 && (
        <ul className="small" style={{ margin: '0 0 8px', paddingLeft: 18 }}>
          {ids.map((id) => (
            <li key={id} className="flex" style={{ gap: 8 }}>
              <span>{nameById.get(id) || `ID ${id}`}</span>
              <button type="button" className="btn btn-danger btn-sm" onClick={() => removeLink(type, id, asParent)}>Убрать связь</button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex" style={{ gap: 8 }}>
        <select className="select" value={selected} onChange={(e) => setSelected(e.target.value)}>
          <option value="">Выберите человека…</option>
          {allPersons.map((p) => <option key={p.id} value={p.id}>{fullName(p)}</option>)}
        </select>
        <button type="button" className="btn btn-outline btn-sm" onClick={onAdd} disabled={!selected}>{addLabel}</button>
      </div>
    </div>
  );

  return (
    <div className="card">
      {person.is_placeholder === 1 && (
        <div className="notice notice-info">
          Это placeholder для неизвестного предка. Когда появятся реальные сведения, заполните поля ниже
          и нажмите «Это реальный человек».
          <div className="form-actions">
            <button type="button" className="btn btn-green btn-sm" onClick={convertPlaceholder}>Это реальный человек</button>
          </div>
        </div>
      )}

      <form onSubmit={save}>
        <div className="form-grid">
          {textFields.map((f) => (
            <div className="field" key={f.key}>
              <label className="label">{f.label}</label>
              <input className="input" type={f.type || 'text'} value={form[f.key] || ''} onChange={set(f.key)} />
            </div>
          ))}
          <div className="field">
            <label className="label">Пол</label>
            <select className="select" value={form.sex || 'unknown'} onChange={set('sex')}>
              <option value="unknown">Не указан</option>
              <option value="male">Мужской</option>
              <option value="female">Женский</option>
            </select>
          </div>
          <div className="field">
            <label className="label">Подтверждение сведений</label>
            <select className="select" value={form.confirmation || 'unknown'} onChange={set('confirmation')}>
              {(Object.keys(confirmationLabels) as (keyof typeof confirmationLabels)[])
                .filter((k) => k !== 'unverified')
                .map((k) => <option key={k} value={k}>{confirmationLabels[k]}</option>)}
            </select>
          </div>
          <div className="field full">
            <label className="label">Биография</label>
            <textarea className="textarea" value={form.biography || ''} onChange={set('biography')} />
          </div>
          <div className="field full">
            <label className="label">Заметки исследователя</label>
            <textarea className="textarea" value={form.notes || ''} onChange={set('notes')} />
          </div>
          <div className="field full">
            <label className="label">Фотография (JPEG, PNG, WebP, GIF — до 5 МБ)</label>
            <div className="flex">
              {person.photo_file && <img src={`/api/files/${person.photo_file}`} alt="Фото" style={{ width: 72, height: 72, borderRadius: '50%', objectFit: 'cover' }} />}
              <input className="input" type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={uploadPhoto} />
            </div>
          </div>
        </div>
        {message && <div className="notice notice-ok">{message}</div>}
        {error && <div className="notice notice-error">{error}</div>}
        <div className="form-actions">
          <button type="submit" className="btn btn-gold">Сохранить изменения</button>
        </div>
      </form>

      <hr style={{ border: 'none', borderTop: '1px solid var(--cream-300)', margin: '22px 0' }} />

      <h3>Семейные связи</h3>
      {linkGroup('Родители', initialParents, selectedParent, setSelectedParent,
        () => addLink('parent_child', Number(selectedParent), setSelectedParent), 'Добавить родителем', true, 'parent_child')}
      {linkGroup('Дети', initialChildren, selectedChild, setSelectedChild,
        addChildLink, 'Добавить ребёнком', false, 'parent_child')}
      {linkGroup('Супруг(а)', initialSpouses, selectedSpouse, setSelectedSpouse,
        () => addLink('spouse', Number(selectedSpouse), setSelectedSpouse), 'Добавить супругом(ой)', true, 'spouse')}

      <hr style={{ border: 'none', borderTop: '1px solid var(--cream-300)', margin: '22px 0' }} />
      <div className="flex">
        <span className="small muted">Удаление записи необратимо (есть резервное копирование на странице «Данные»).</span>
        <span className="spacer" />
        <button type="button" className="btn btn-danger btn-sm" onClick={removePerson}>Удалить запись</button>
      </div>
    </div>
  );
}
