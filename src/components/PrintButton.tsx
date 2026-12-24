'use client';

export default function PrintButton() {
  return (
    <div className="no-print btn-row">
      <button className="btn btn-gold" onClick={() => window.print()}>Сохранить в PDF</button>
      <span className="small muted">В диалоге печати выберите «Сохранить как PDF». Стили печати уже настроены: навигация и кнопки скрыты.</span>
    </div>
  );
}
