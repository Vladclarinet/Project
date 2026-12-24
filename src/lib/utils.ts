import type { Person, Confirmation } from './types';

const MONTHS = [
  'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
  'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря',
];

export function formatDate(iso: string): string {
  if (!iso) return '';
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return iso;
  const month = MONTHS[parseInt(m[2], 10) - 1] || m[2];
  return `${parseInt(m[3], 10)} ${month} ${m[1]} г.`;
}

export function yearOf(date: string): string {
  const m = /^(\d{4})/.exec(date || '');
  return m ? m[1] : '';
}

export function fullName(p: Person): string {
  if (p.is_placeholder) return 'Информация ожидается';
  return [p.first_name, p.patronymic, p.last_name].filter((s) => s.trim()).join(' ');
}

export function shortName(p: Person): string {
  if (p.is_placeholder) return 'Неизвестный предок';
  const parts = [p.first_name, p.last_name].filter((s) => s.trim());
  return parts.join(' ') || 'Без имени';
}

export function initials(p: Person): string {
  if (p.is_placeholder) return '?';
  const a = p.first_name.trim().charAt(0);
  const b = p.last_name.trim().charAt(0);
  return (a + b).toUpperCase() || '?';
}

export const confirmationLabels: Record<Confirmation | 'unverified', string> = {
  confirmed: 'Подтверждено документом',
  family: 'Со слов семьи',
  hypothesis: 'Гипотеза',
  unknown: 'Не установлено',
  unverified: 'Требует проверки',
};

export function kinshipLabel(distance: number, sex: string, direction: 'ancestor' | 'descendant' | 'relative'): string {
  if (distance === 0) return 'Основной человек древа';
  if (direction === 'ancestor') {
    if (distance === 1) return sex === 'female' ? 'Мать' : 'Отец';
    if (distance === 2) return sex === 'female' ? 'Бабушка' : 'Дед';
    if (distance === 3) return sex === 'female' ? 'Прабабушка' : 'Прадед';
    if (distance === 4) return sex === 'female' ? 'Прапрабабушка' : 'Прапрадед';
    return `Прямой предок, ${distance}-е колено`;
  }
  if (direction === 'descendant') {
    if (distance === 1) return sex === 'female' ? 'Дочь' : 'Сын';
    if (distance === 2) return sex === 'female' ? 'Внучка' : 'Внук';
    if (distance === 3) return sex === 'female' ? 'Правнучка' : 'Правнук';
    return `Прямой потомок, ${distance}-е колено`;
  }
  return `Родственник (${distance}-я степень родства)`;
}
