import type { Metadata } from 'next';
import './globals.css';
import Header from '@/components/Header';

export const metadata: Metadata = {
  title: {
    default: 'Семейный архив — Резниковы и Шахтер',
    template: '%s — Семейный архив',
  },
  description: 'Интерактивная цифровая история семьи Резниковых и Шахтер: семейное древо, карточки предков, архивные источники, карта и хронология.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body>
        <Header />
        <main id="root-content">{children}</main>
        <footer className="site-footer no-print">
          <div className="container">
            <div>
              <strong>Семейный архив «Резниковы и Шахтер»</strong> — цифровая семейная летопись.
            </div>
            <div>
              Каждый факт имеет источник или пометку «со слов семьи». Неизвестные сведения отмечаются как «Не установлено» и не заполняются предположениями.
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
