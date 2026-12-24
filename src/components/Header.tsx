'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const links = [
  { href: '/', label: 'Главная' },
  { href: '/tree', label: 'Семейное древо' },
  { href: '/places', label: 'Карта семьи' },
  { href: '/timeline', label: 'Хронология' },
  { href: '/surnames', label: 'Фамилии' },
  { href: '/book', label: 'Семейная книга' },
  { href: '/research', label: 'Исследование' },
  { href: '/data', label: 'Данные' },
];

export default function Header() {
  const pathname = usePathname();
  return (
    <header className="site-header no-print">
      <div className="container">
        <Link href="/" className="brand">
          Семейный архив
          <small>Резниковы и Шахтер · интерактивная история семьи</small>
        </Link>
        <nav className="nav">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className={pathname === l.href ? 'active' : ''}>
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
