'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function DataManager() {
  const router = useRouter();
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const importGedcom = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setMessage('');
    setError('');
    try {
      const text = await file.text();
      const res = await fetch('/api/gedcom/import', {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        body: text,
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || 'Ошибка импорта');
      setMessage(`GEDCOM импортирован: людей — ${body.imported}, семейных связей — ${body.links}. Импортированные записи помечены как гипотезы и требуют проверки.`);
      router.refresh();
    } catch (err) {
      setError(String(err));
    }
  };

  const importBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setMessage('');
    setError('');
    try {
      const data = JSON.parse(await file.text());
      if (!confirm('Текущие данные будет заменены содержимым резервной копии. Продолжить?')) return;
      const res = await fetch('/api/backup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || 'Ошибка восстановления');
      setMessage(`Копия восстановлена: людей — ${body.persons}, источников — ${body.sources}.`);
      router.refresh();
    } catch (err) {
      setError(String(err));
    }
  };

  return (
    <div>
      {message && <div className="notice notice-ok">{message}</div>}
      {error && <div className="notice notice-error">{error}</div>}

      <div className="grid-2 mt-2">
        <div className="card">
          <h3>GEDCOM</h3>
          <p className="small muted">Обмен семейными данными с другими генеалогическими программами (Gramplets, Ancestry, Genealogy и др.).</p>
          <div className="btn-row">
            <a href="/api/gedcom/export" className="btn btn-green btn-sm">Скачать GEDCOM (.ged)</a>
          </div>
          <div className="field mt-2">
            <label className="label">Импорт из GEDCOM-файла</label>
            <input className="input" type="file" accept=".ged,.gedcom,text/plain" onChange={importGedcom} />
            <p className="small muted">Импортированные записи получают статус «Гипотеза» и требуют проверки источников.</p>
          </div>
        </div>

        <div className="card">
          <h3>Резервное копирование</h3>
          <p className="small muted">Полный экспорт базы (люди, связи, источники, места) в JSON. Регулярно создавайте копии.</p>
          <div className="btn-row">
            <a href="/api/backup?download=1" className="btn btn-green btn-sm">Скачать резервную копию (JSON)</a>
          </div>
          <div className="field mt-2">
            <label className="label">Восстановление из копии</label>
            <input className="input" type="file" accept=".json,application/json" onChange={importBackup} />
            <p className="small muted">Внимание: восстановление заменяет все текущие данные.</p>
          </div>
        </div>
      </div>

      <div className="notice notice-info mt-2">
        База данных SQLite хранится в файле <code>data/family.db</code> внутри проекта.
        При остановленном приложении её также можно копировать вручную вместе с папкой <code>data/uploads</code> (фотографии).
      </div>
    </div>
  );
}
