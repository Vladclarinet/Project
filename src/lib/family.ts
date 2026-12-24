import type { FamilyData, Person } from './types';

export function parentsOf(data: FamilyData, id: number): Person[] {
  const ids = data.parentChild.filter((l) => l.child_id === id).map((l) => l.parent_id);
  return data.persons.filter((p) => ids.includes(p.id));
}

export function childrenOf(data: FamilyData, id: number): Person[] {
  const ids = data.parentChild.filter((l) => l.parent_id === id).map((l) => l.child_id);
  return data.persons.filter((p) => ids.includes(p.id));
}

export function spousesOf(data: FamilyData, id: number): Person[] {
  const ids = data.spouses
    .filter((s) => s.person_a === id || s.person_b === id)
    .map((s) => (s.person_a === id ? s.person_b : s.person_a));
  return data.persons.filter((p) => ids.includes(p.id));
}

export function getProgband(data: FamilyData): Person | undefined {
  const real = data.persons.filter((p) => !p.is_placeholder);
  const withParentsNoChildren = real.find(
    (p) => parentsOf(data, p.id).length > 0 && childrenOf(data, p.id).length === 0,
  );
  return withParentsNoChildren || real[0] || data.persons[0];
}

export interface KinshipInfo {
  distance: number;
  direction: 'ancestor' | 'descendant' | 'relative';
}

export function kinshipMap(data: FamilyData, rootId: number): Map<number, KinshipInfo> {
  const result = new Map<number, KinshipInfo>();
  const parentsIds = (id: number) => data.parentChild.filter((l) => l.child_id === id).map((l) => l.parent_id);
  const childrenIds = (id: number) => data.parentChild.filter((l) => l.parent_id === id).map((l) => l.child_id);
  interface State { id: number; distance: number; kinds: Set<string> }
  const queue: State[] = [{ id: rootId, distance: 0, kinds: new Set() }];
  result.set(rootId, { distance: 0, direction: 'ancestor' });
  const best = new Map<number, number>([[rootId, 0]]);
  while (queue.length > 0) {
    const cur = queue.shift()!;
    const next: { id: number; kind: string }[] = [
      ...parentsIds(cur.id).map((id) => ({ id, kind: 'ancestor' })),
      ...childrenIds(cur.id).map((id) => ({ id, kind: 'descendant' })),
    ];
    for (const n of next) {
      const distance = cur.distance + 1;
      const prev = best.get(n.id);
      if (prev !== undefined && prev <= distance) continue;
      best.set(n.id, distance);
      const kinds = new Set(cur.kinds);
      kinds.add(n.kind);
      const direction = kinds.size === 1 ? (n.kind as 'ancestor' | 'descendant') : 'relative';
      result.set(n.id, { distance, direction });
      queue.push({ id: n.id, distance, kinds });
    }
  }
  return result;
}

export function branchMap(data: FamilyData, rootId: number): Map<number, 'proband' | 'father' | 'mother'> {
  const result = new Map<number, 'proband' | 'father' | 'mother'>();
  result.set(rootId, 'proband');
  const queue: { id: number; branch: 'father' | 'mother' }[] = [];
  const parents = parentsOf(data, rootId);
  for (const p of parents) {
    const branch = p.sex === 'male' ? 'father' : p.sex === 'female' ? 'mother' : 'father';
    result.set(p.id, branch);
    queue.push({ id: p.id, branch });
  }
  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (const p of parentsOf(data, cur.id)) {
      if (result.has(p.id)) continue;
      result.set(p.id, cur.branch);
      queue.push({ id: p.id, branch: cur.branch });
    }
  }
  return result;
}
