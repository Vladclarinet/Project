import type { FamilyData, Person } from './types';

function xref(prefix: string, id: number): string {
  return `@${prefix}${id}@`;
}

const GED_MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

function gedDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return iso;
  const month = GED_MONTHS[parseInt(m[2], 10) - 1];
  if (!month) return iso;
  return `${parseInt(m[3], 10)} ${month} ${m[1]}`;
}

export function generateGedcom(data: FamilyData): string {
  const lines: string[] = [
    '0 HEAD',
    '1 SOUR FamilyArchive',
    '2 NAME «Семейный архив Резниковых и Шахтер»',
    '1 GEDC',
    '2 VERS 5.5.1',
    '2 FORM LINEAGE-LINKED',
    '1 CHAR UTF-8',
    '1 DEST ANOTHER SYSTEM',
  ];
  for (const p of data.persons) {
    lines.push(`0 ${xref('I', p.id)} INDI`);
    if (!p.is_placeholder) {
      const name = [p.first_name, p.patronymic].filter(Boolean).join(' ');
      lines.push(`1 NAME ${name}${p.last_name ? ` /${p.last_name}/` : ''}`);
      lines.push(`1 SEX ${p.sex === 'male' ? 'M' : p.sex === 'female' ? 'F' : ''}`);
    } else {
      lines.push('1 NAME Информация ожидается / /');
    }
    if (p.birth_date || p.birth_place) {
      lines.push('1 BIRT');
      if (p.birth_date) lines.push(`2 DATE ${gedDate(p.birth_date)}`);
      if (p.birth_place) lines.push(`2 PLAC ${p.birth_place}`);
    }
    if (p.death_date || p.death_place) {
      lines.push('1 DEAT');
      if (p.death_date) lines.push(`2 DATE ${gedDate(p.death_date)}`);
      if (p.death_place) lines.push(`2 PLAC ${p.death_place}`);
    }
    if (p.occupation) lines.push(`1 OCCU ${p.occupation}`);
    if (p.biography) lines.push(`1 NOTE ${p.biography.replace(/\n/g, ' ')}`);
    if (p.confirmation) lines.push(`1 NOTE Уровень подтверждения: ${p.confirmation}`);
  }
  const familyIds = new Map<string, number>();
  let famCounter = 0;
  const famId = (key: string) => {
    if (!familyIds.has(key)) familyIds.set(key, ++famCounter);
    return familyIds.get(key)!;
  };
  const childrenByFamily = new Map<string, number[]>();
  for (const l of data.parentChild) {
    const parent = data.persons.find((p) => p.id === l.parent_id);
    if (!parent) continue;
    const key = parent.sex === 'female' ? `M${l.parent_id}` : `F${l.parent_id}`;
    const other = data.parentChild.find((o) => o.child_id === l.child_id && o.parent_id !== l.parent_id);
    const familyKey = other ? [l.parent_id, other.parent_id].sort((a, b) => a - b).join('-') : key;
    famId(familyKey);
    if (!childrenByFamily.has(familyKey)) childrenByFamily.set(familyKey, []);
    childrenByFamily.get(familyKey)!.push(l.child_id);
  }
  for (const [familyKey, childIds] of childrenByFamily) {
    const ids = familyKey.includes('-') ? familyKey.split('-').map(Number) : null;
    const famNum = famId(familyKey);
    lines.push(`0 ${xref('F', famNum)} FAM`);
    if (ids) {
      for (const pid of ids) {
        const p = data.persons.find((x) => x.id === pid);
        if (!p) continue;
        lines.push(`1 ${p.sex === 'male' ? 'HUSB' : 'WIFE'} ${xref('I', pid)}`);
      }
    } else {
      const pid = Number(familyKey.slice(1));
      const p = data.persons.find((x) => x.id === pid);
      if (p) lines.push(`1 ${p.sex === 'male' ? 'HUSB' : 'WIFE'} ${xref('I', pid)}`);
    }
    for (const cid of childIds) lines.push(`1 CHIL ${xref('I', cid)}`);
  }
  let spouseFam = 1000;
  for (const s of data.spouses) {
    lines.push(`0 ${xref('F', spouseFam++)} FAM`);
    lines.push(`1 HUSB ${xref('I', s.person_a)}`);
    lines.push(`1 WIFE ${xref('I', s.person_b)}`);
  }
  lines.push('0 TRL');
  return lines.join('\n');
}

interface GedPerson {
  first_name: string;
  last_name: string;
  patronymic: string;
  sex: string;
  birth_date: string;
  birth_place: string;
  death_date: string;
  death_place: string;
  occupation: string;
  biography: string;
}

function normalizeDate(value: string): string {
  const m = /^(\d{1,2})\s+([A-Z][a-z]{2})\s+(\d{4})/.exec(value.trim());
  const months: Record<string, string> = {
    JAN: '01', FEB: '02', MAR: '03', APR: '04', MAY: '05', JUN: '06',
    JUL: '07', AUG: '08', SEP: '09', OCT: '10', NOV: '11', DEC: '12',
  };
  if (m && months[m[2].toUpperCase()]) {
    return `${m[3]}-${months[m[2].toUpperCase()]}-${m[1].padStart(2, '0')}`;
  }
  if (/^\d{4}$/.test(value.trim())) return value.trim();
  return value.trim();
}

export function parseGedcom(text: string): { persons: GedPerson[]; links: { parentIndex: number; childIndex: number }[] } {
  const rows = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const persons: (GedPerson & { xref: string })[] = [];
  const fams: { husb?: string; wife?: string; children: string[] }[] = [];
  let current: (GedPerson & { xref: string }) | null = null;
  let currentFam: { husb?: string; wife?: string; children: string[] } | null = null;
  let section = '';

  for (const row of rows) {
    const match = /^(\d+)\s+(?:(@[^@]+@)\s+)?([A-Z_0-9]+)\s?(.*)$/.exec(row);
    if (!match) continue;
    const [, levelStr, xrefId, tag, value] = match;
    const level = parseInt(levelStr, 10);
    if (level === 0) {
      current = null;
      currentFam = null;
      section = '';
      if (tag === 'INDI' && xrefId) {
        current = { xref: xrefId, first_name: '', last_name: '', patronymic: '', sex: 'unknown', birth_date: '', birth_place: '', death_date: '', death_place: '', occupation: '', biography: '' };
        persons.push(current);
        section = 'INDI';
      } else if (tag === 'FAM') {
        currentFam = { children: [] };
        fams.push(currentFam);
        section = 'FAM';
      }
      continue;
    }
    if (section === 'INDI' && current) {
      if (level === 1) {
        section = tag;
        if (tag === 'NAME') {
          const surname = /\/(.*?)\//.exec(value);
          const rest = value.replace(/\/.*?\//, '').trim();
          current.last_name = surname ? surname[1] : '';
          const parts = rest.split(/\s+/).filter(Boolean);
          current.first_name = parts[0] || '';
          current.patronymic = parts[1] || '';
        } else if (tag === 'SEX') {
          current.sex = value === 'M' ? 'male' : value === 'F' ? 'female' : 'unknown';
        } else if (tag === 'OCCU') {
          current.occupation = value;
        } else if (tag === 'NOTE') {
          current.biography = value;
        } else if (tag === 'BIRT' || tag === 'DEAT') {
          section = tag;
        }
      } else if (level === 2) {
        const sec = section as string;
        if (sec === 'BIRT' || sec === 'DEAT') {
          if (tag === 'DATE') {
            if (sec === 'BIRT') current.birth_date = normalizeDate(value);
            else current.death_date = normalizeDate(value);
          } else if (tag === 'PLAC') {
            if (sec === 'BIRT') current.birth_place = value;
            else current.death_place = value;
          }
        }
      }
    } else if (section === 'FAM' && currentFam && level === 1) {
      if (tag === 'HUSB') currentFam.husb = value;
      else if (tag === 'WIFE') currentFam.wife = value;
      else if (tag === 'CHIL') currentFam.children.push(value);
    }
  }

  const links: { parentIndex: number; childIndex: number }[] = [];
  for (const fam of fams) {
    for (const childXref of fam.children) {
      const childIndex = persons.findIndex((p) => p.xref === childXref);
      if (childIndex < 0) continue;
      for (const parentXref of [fam.husb, fam.wife]) {
        if (!parentXref) continue;
        const parentIndex = persons.findIndex((p) => p.xref === parentXref);
        if (parentIndex >= 0) links.push({ parentIndex, childIndex });
      }
    }
  }
  return { persons: persons.map(({ xref: _xref, ...rest }) => rest), links };
}

export function personFromGedcom(p: GedPerson): Record<string, unknown> {
  return {
    first_name: p.first_name,
    last_name: p.last_name,
    patronymic: p.patronymic,
    sex: p.sex,
    birth_date: p.birth_date,
    birth_place: p.birth_place,
    death_date: p.death_date,
    death_place: p.death_place,
    occupation: p.occupation,
    photo_file: '',
    biography: p.biography,
    is_placeholder: 0,
    confirmation: 'hypothesis',
    notes: 'Импортировано из GEDCOM. Требует проверки источников.',
  };
}

export type { Person };
