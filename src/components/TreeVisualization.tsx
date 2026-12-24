'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { hierarchy, tree } from 'd3-hierarchy';
import type { FamilyData, Person } from '@/lib/types';
import { parentsOf, branchMap, kinshipMap } from '@/lib/family';
import { fullName, kinshipLabel } from '@/lib/utils';

interface Datum {
  person: Person;
  children: Datum[];
}

interface Pos {
  x: number;
  y: number;
}

const MAX_GENERATIONS = 19;
const LEVEL_HEIGHT = 170;
const NODE_W = 210;
const NODE_H = 62;

function truncate(s: string, n: number): string {
  return s.length > n ? `${s.slice(0, n - 1)}…` : s;
}

export default function TreeVisualization({ data, rootId }: { data: FamilyData; rootId: number }) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState({ w: 900, h: 640 });
  const [collapsed, setCollapsed] = useState<Set<number>>(new Set());
  const [showUnknown, setShowUnknown] = useState(true);
  const [branchFilter, setBranchFilter] = useState<'all' | 'father' | 'mother'>('all');
  const [transform, setTransform] = useState({ k: 1, x: 0, y: 0 });
  const dragRef = useRef<{ x: number; y: number } | null>(null);
  const movedRef = useRef(false);

  const branches = useMemo(() => branchMap(data, rootId), [data, rootId]);
  const kinship = useMemo(() => kinshipMap(data, rootId), [data, rootId]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const buildDatum = useCallback(
    (id: number, depth: number): Datum | null => {
      if (depth >= MAX_GENERATIONS) return null;
      const person = data.persons.find((p) => p.id === id);
      if (!person) return null;
      if (collapsed.has(id)) return { person, children: [] };
      const parents = parentsOf(data, id).filter((p) => showUnknown || !p.is_placeholder);
      const children = parents
        .map((p) => buildDatum(p.id, depth + 1))
        .filter((d): d is Datum => d !== null);
      return { person, children };
    },
    [data, collapsed, showUnknown],
  );

  const { positions, links, bounds, generations } = useMemo(() => {
    const rootData = buildDatum(rootId, 0);
    if (!rootData) return { positions: new Map<number, Pos>(), links: [] as { sx: number; sy: number; tx: number; ty: number; targetId: number }[], bounds: null, generations: 0 };
    const root = tree<Datum>().nodeSize([NODE_W + 30, LEVEL_HEIGHT])(
      hierarchy<Datum>(rootData, (d) => d.children),
    );
    const maxDepth = Math.max(...root.descendants().map((d) => d.depth));
    const pos = new Map<number, Pos>();
    for (const d of root.descendants()) {
      pos.set(d.data.person.id, { x: d.x, y: (maxDepth - d.depth) * LEVEL_HEIGHT });
    }
    const linkList = root.links().map((l) => ({
      sx: pos.get(l.source.data.person.id)!.x,
      sy: pos.get(l.source.data.person.id)!.y,
      tx: pos.get(l.target.data.person.id)!.x,
      ty: pos.get(l.target.data.person.id)!.y,
      targetId: l.target.data.person.id,
    }));
    const xs = [...pos.values()].map((p) => p.x);
    const ys = [...pos.values()].map((p) => p.y);
    const bounds = {
      minX: Math.min(...xs) - NODE_W / 2,
      maxX: Math.max(...xs) + NODE_W / 2,
      minY: Math.min(...ys) - NODE_H / 2 - 20,
      maxY: Math.max(...ys) + NODE_H / 2,
    };
    return { positions: pos, links: linkList, bounds, generations: maxDepth + 1 };
  }, [buildDatum, rootId]);

  const fit = useCallback(() => {
    if (!bounds || size.w === 0) return;
    const contentW = bounds.maxX - bounds.minX + 60;
    const contentH = bounds.maxY - bounds.minY + 60;
    const k = Math.min(size.w / contentW, size.h / contentH, 1.1);
    setTransform({
      k,
      x: (size.w - (bounds.maxX - bounds.minX) * k) / 2 - bounds.minX * k,
      y: (size.h - (bounds.maxY - bounds.minY) * k) / 2 - bounds.minY * k,
    });
  }, [bounds, size]);

  useEffect(() => {
    fit();
  }, [fit]);

  const zoomAt = useCallback((clientX: number, clientY: number, factor: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    setTransform((t) => {
      const k = Math.min(3, Math.max(0.2, t.k * factor));
      const scale = k / t.k;
      return { k, x: px - (px - t.x) * scale, y: py - (py - t.y) * scale };
    });
  }, []);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const handler = (e: WheelEvent) => {
      e.preventDefault();
      zoomAt(e.clientX, e.clientY, e.deltaY < 0 ? 1.15 : 1 / 1.15);
    };
    svg.addEventListener('wheel', handler, { passive: false });
    return () => svg.removeEventListener('wheel', handler);
  }, [zoomAt]);

  const toggleCollapsed = (id: number) => {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const nodeStyle = (p: Person) => {
    if (p.is_placeholder) return { fill: '#f5eedd', stroke: '#6f6a58', dashed: true, color: '#6f6a58' };
    const branch = branches.get(p.id);
    if (branch === 'proband') return { fill: '#14291f', stroke: '#c9a227', dashed: false, color: '#e9d18a' };
    if (branch === 'father') return { fill: '#c9a227', stroke: '#a8891f', dashed: false, color: '#0e1f18' };
    if (branch === 'mother') return { fill: '#274c3a', stroke: '#14291f', dashed: false, color: '#f5eedd' };
    return { fill: '#ece0c6', stroke: '#6f6a58', dashed: false, color: '#26251c' };
  };

  return (
    <div>
      <div className="tree-toolbar no-print">
        <button className={`btn btn-sm ${branchFilter === 'all' ? 'btn-green' : 'btn-outline'}`} onClick={() => setBranchFilter('all')}>Все ветви</button>
        <button className={`btn btn-sm ${branchFilter === 'father' ? 'btn-gold' : 'btn-outline'}`} onClick={() => setBranchFilter('father')}>Резниковы (отцовская)</button>
        <button className={`btn btn-sm ${branchFilter === 'mother' ? 'btn-green' : 'btn-outline'}`} onClick={() => setBranchFilter('mother')}>Шахтер (материнская)</button>
        <label className="small flex" style={{ gap: 6 }}>
          <input type="checkbox" checked={showUnknown} onChange={(e) => setShowUnknown(e.target.checked)} />
          показывать неизвестные ветви
        </label>
        <span className="spacer" />
        <button className="btn btn-sm btn-outline" onClick={() => zoomAt(size.w / 2 + (svgRef.current?.getBoundingClientRect().left || 0), size.h / 2 + (svgRef.current?.getBoundingClientRect().top || 0), 1.25)}>＋</button>
        <button className="btn btn-sm btn-outline" onClick={() => zoomAt(size.w / 2 + (svgRef.current?.getBoundingClientRect().left || 0), size.h / 2 + (svgRef.current?.getBoundingClientRect().top || 0), 0.8)}>－</button>
        <button className="btn btn-sm btn-outline" onClick={fit}>Вписать</button>
      </div>

      <div className="tree-canvas" ref={containerRef}>
        <svg
          ref={svgRef}
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            dragRef.current = { x: e.clientX, y: e.clientY };
            movedRef.current = false;
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            const drag = dragRef.current;
            if (!drag) return;
            const dx = e.clientX - drag.x;
            const dy = e.clientY - drag.y;
            if (Math.abs(dx) + Math.abs(dy) > 2) movedRef.current = true;
            dragRef.current = { x: e.clientX, y: e.clientY };
            setTransform((t) => ({ ...t, x: t.x + dx, y: t.y + dy }));
          }}
          onPointerUp={() => {
            dragRef.current = null;
          }}
        >
          <g transform={`translate(${transform.x},${transform.y}) scale(${transform.k})`}>
            {links.map((l, i) => {
              const dim = branchFilter !== 'all' && branches.get(l.targetId) !== branchFilter;
              return (
                <path
                  key={i}
                  d={`M ${l.sx} ${l.sy} C ${l.sx} ${(l.sy + l.ty) / 2}, ${l.tx} ${(l.sy + l.ty) / 2}, ${l.tx} ${l.ty}`}
                  fill="none"
                  stroke={dim ? '#ddd3ba' : '#a8891f'}
                  strokeWidth={dim ? 1 : 2}
                  opacity={dim ? 0.4 : 0.8}
                />
              );
            })}
            {[...positions.entries()].map(([id, pos]) => {
              const person = data.persons.find((p) => p.id === id);
              if (!person) return null;
              const style = nodeStyle(person);
              const branch = branches.get(id);
              const dim = branchFilter !== 'all' && branch !== branchFilter;
              const kin = kinship.get(id);
              const hasParents = parentsOf(data, id).length > 0;
              const isCollapsed = collapsed.has(id);
              return (
                <g
                  key={id}
                  transform={`translate(${pos.x},${pos.y})`}
                  opacity={dim ? 0.15 : 1}
                  style={{ cursor: 'pointer' }}
                  onClick={() => {
                    if (movedRef.current) return;
                    router.push(`/person/${id}`);
                  }}
                >
                  <rect
                    x={-NODE_W / 2}
                    y={-NODE_H / 2}
                    width={NODE_W}
                    height={NODE_H}
                    rx={10}
                    fill={style.fill}
                    stroke={style.stroke}
                    strokeWidth={branch === 'proband' ? 3 : 2}
                    strokeDasharray={style.dashed ? '6 4' : undefined}
                  />
                  <text textAnchor="middle" y={-4} fontSize={14} fontWeight={700} fill={style.color} fontFamily="Georgia, serif">
                    {truncate(fullName(person), 28)}
                  </text>
                  <text textAnchor="middle" y={16} fontSize={11} fill={style.color} opacity={0.85}>
                    {kin ? kinshipLabel(kin.distance, person.sex, kin.direction) : ''}
                    {person.birth_date ? ` · ${person.birth_date.slice(0, 4)}` : ''}
                  </text>
                  {hasParents && (
                    <g
                      transform={`translate(0,${-NODE_H / 2 - 14})`}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleCollapsed(id);
                      }}
                      style={{ cursor: 'pointer' }}
                    >
                      <circle r={11} fill="#fbf8ef" stroke="#a8891f" strokeWidth={1.5} />
                      <text textAnchor="middle" y={4} fontSize={14} fill="#a8891f" fontWeight={700}>
                        {isCollapsed ? '+' : '−'}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      <div className="tree-legend no-print">
        <span><span className="legend-dot" style={{ background: '#14291f' }} />Пробанд</span>
        <span><span className="legend-dot" style={{ background: '#c9a227' }} />Отцовская линия — Резниковы</span>
        <span><span className="legend-dot" style={{ background: '#274c3a' }} />Материнская линия — Шахтер</span>
        <span><span className="legend-dot" style={{ background: '#f5eedd', border: '1px dashed #6f6a58' }} />Неисследованная ветвь</span>
        <span className="muted">Показано поколений: {generations} из {MAX_GENERATIONS} возможных</span>
      </div>
      <p className="small muted no-print">
        Кружок «+» / «−» над карточкой сворачивает или разворачивает ветвь предков. Совпадения по имени или фамилии
        с другими людьми не объединяются — только документально подтверждённые или явно обозначенные семейные связи.
      </p>
    </div>
  );
}
