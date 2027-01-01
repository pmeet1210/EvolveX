import React, { useEffect, useMemo, useRef, useState } from 'react';
import './sideTable.css';
import { dishes as defaultDishes, CATEGORIES, RING_SCALE } from './sideTableData';

/* ---------- small helpers ---------- */
const ROT = [-2, 2.2, -1.4, 2.6, -2.6, 1.6];
const NUDGE = [0, 14, -8, 10, 4, -6];
const ALL = 'All';

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const canTilt = () =>
  typeof window !== 'undefined' &&
  window.matchMedia &&
  window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
  !prefersReducedMotion();

/* Reveal once when scrolled into view (falls back to visible). */
function useInView(threshold = 0.22) {
  const ref = useRef(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (typeof IntersectionObserver === 'undefined' || prefersReducedMotion()) {
      setSeen(true);
      return undefined;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);
  return [ref, seen];
}

/* Count 0 → value once `active` becomes true. */
function CountUp({ value, active, duration = 900 }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!active) return undefined;
    if (prefersReducedMotion()) {
      setN(value);
      return undefined;
    }
    let raf;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min((now - start) / duration, 1);
      setN(Math.round(value * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, value, duration]);
  return <>{n}</>;
}

/* Cursor-driven tilt via CSS variables (desktop pointers only). */
function useTilt() {
  const ref = useRef(null);
  const onMove = (e) => {
    const el = ref.current;
    if (!el || !canTilt()) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left - r.width / 2) / (r.width / 2);
    const y = (e.clientY - r.top - r.height / 2) / (r.height / 2);
    el.style.setProperty('--est-ty', `${(x * 9).toFixed(2)}deg`);
    el.style.setProperty('--est-tx', `${(-y * 9).toFixed(2)}deg`);
  };
  const onLeave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty('--est-tx', '0deg');
    el.style.setProperty('--est-ty', '0deg');
  };
  return { ref, onMouseMove: onMove, onMouseLeave: onLeave };
}

/* ---------- pieces ---------- */
function Photo({ dish, eager }) {
  const [state, setState] = useState('loading'); // loading | ok | failed
  const imgRef = useRef(null);
  useEffect(() => {
    setState('loading');
    const img = imgRef.current;
    if (img && img.complete) setState(img.naturalWidth > 0 ? 'ok' : 'failed');
  }, [dish.image]);

  return (
    <div className="est-photo" style={{ '--est-mood': dish.mood || '#3a5a45' }}>
      {state !== 'failed' && dish.image && (
        <img
          ref={imgRef}
          src={dish.image}
          alt={dish.imageAlt || dish.name}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          className={state === 'ok' ? 'is-loaded' : ''}
          onLoad={() => setState('ok')}
          onError={() => setState('failed')}
        />
      )}
      {state === 'failed' && (
        <div className="est-photo-fallback" role="img" aria-label={dish.imageAlt || dish.name}>
          <span>{dish.name.charAt(0)}</span>
        </div>
      )}
      <span className="est-shine" aria-hidden="true" />
    </div>
  );
}

function Ring({ icon, value, unit, label, scale, color, size, active, lead }) {
  const stroke = size > 56 ? 5 : 4;
  const r = (size - stroke - 2) / 2;
  const c = 2 * Math.PI * r;
  const off = c * (1 - Math.min(value / scale, 1));
  return (
    <div className={`est-stat${lead ? ' est-stat--lead' : ''}`} style={{ '--est-ring': color }}>
      <div className="est-ring" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
          <circle className="est-ring-track" cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} />
          <circle
            className="est-ring-bar"
            cx={size / 2}
            cy={size / 2}
            r={r}
            strokeWidth={stroke}
            style={{ '--c': c, '--off': active ? off : c }}
          />
        </svg>
        <span className="est-ring-icon" aria-hidden="true">{icon}</span>
      </div>
      <div className="est-stat-text">
        <strong>
          <CountUp value={value} active={active} />
          <small>{unit}</small>
        </strong>
        <span>{label}</span>
      </div>
    </div>
  );
}

function Stats({ dish, active, size }) {
  return (
    <div className="est-stats" role="list" aria-label={`Nutrition for ${dish.name}`}>
      <Ring lead icon="💪" value={dish.protein} unit=" g" label="protein" scale={RING_SCALE.protein} color="var(--est-accent)" size={size} active={active} />
      <Ring icon="🔥" value={dish.calories} unit=" kcal" label="calories" scale={RING_SCALE.calories} color="var(--est-warm)" size={size} active={active} />
      <Ring icon="⚖️" value={dish.weight} unit=" g" label="weight" scale={RING_SCALE.weight} color="var(--est-cool)" size={size} active={active} />
    </div>
  );
}

function Underline({ color, wide }) {
  return (
    <svg className="est-underline" viewBox={wide ? '0 0 300 10' : '0 0 200 10'} preserveAspectRatio="none" aria-hidden="true">
      <path d={wide ? 'M2 6 Q 75 2 150 6 T 298 5' : 'M2 6 Q 50 2 100 6 T 198 5'} style={{ stroke: color }} />
    </svg>
  );
}

const BADGES = {
  protein: { label: 'Top protein', icon: '💪' },
  lightest: { label: 'Lightest', icon: '🪶' },
  fastest: { label: 'Fastest', icon: '⚡' },
};

function Badge({ kind }) {
  const b = BADGES[kind];
  if (!b) return null;
  return (
    <span className={`est-ribbon est-ribbon--${kind}`}>
      <span aria-hidden="true">{b.icon}</span> {b.label}
    </span>
  );
}

function FeaturedCard({ dish, badges, index }) {
  const [ref, seen] = useInView(0.15);
  const tilt = useTilt();
  return (
    <article ref={ref} className={`est-featured${seen ? ' is-in' : ''}`} aria-label={`Featured dish: ${dish.name}`}>
      <span className="est-flag">★ Editor's pick</span>
      <div className="est-print-wrap est-print-wrap--lg" {...tilt}>
        <div className="est-print">
          <Photo dish={dish} eager />
        </div>
        <span className="est-tape" aria-hidden="true" />
        <span className="est-float est-float--protein" aria-hidden="true">
          <b>{dish.protein} g</b> protein
        </span>
        <span className="est-float est-float--time" aria-hidden="true">⏱ {dish.prepTime} min</span>
      </div>
      <div className="est-copy">
        <div className="est-meta">
          <span className="est-cat">{dish.category}</span>
          {badges.map((k) => <Badge key={k} kind={k} />)}
        </div>
        <h3 className="est-name est-name--lg">
          {dish.name}
          <Underline color={dish.mood} wide />
        </h3>
        <p className="est-desc">{dish.description}</p>
        <Stats dish={dish} active={seen} size={64} />
      </div>
    </article>
  );
}

function DishRow({ dish, index, reverse, badges }) {
  const [ref, seen] = useInView(0.22);
  const tilt = useTilt();
  return (
    <article
      ref={ref}
      className={`est-row${reverse ? ' is-rev' : ''}${seen ? ' is-in' : ''}`}
      style={{ '--est-rot': `${ROT[index % ROT.length]}deg`, '--est-nudge': `${NUDGE[index % NUDGE.length]}px` }}
    >
      <span className="est-index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
      <div className="est-print-wrap" {...tilt}>
        <div className="est-print"><Photo dish={dish} /></div>
        {badges[0] && <Badge kind={badges[0]} />}
      </div>
      <div className="est-details">
        <div className="est-meta">
          <span className="est-cat">{dish.category}</span>
          <span className="est-time">⏱ {dish.prepTime} min</span>
        </div>
        <h3 className="est-name">
          {dish.name}
          <Underline color={dish.mood} />
        </h3>
        <p className="est-desc">{dish.description}</p>
        <Stats dish={dish} active={seen} size={46} />
      </div>
    </article>
  );
}

/* Badges are derived from the data, never hand-typed. */
function computeBadges(list) {
  const out = {};
  const give = (kind, pick) => {
    if (list.length < 2) return;
    const winner = list.reduce((a, b) => (pick(b, a) ? b : a));
    out[winner.id] = [...(out[winner.id] || []), kind];
  };
  give('protein', (b, a) => b.protein > a.protein);
  give('lightest', (b, a) => b.calories < a.calories);
  give('fastest', (b, a) => b.prepTime < a.prepTime);
  return out;
}

/* ---------- main component ---------- */
export default function SideTableMenu({
  dishes = defaultDishes,
  categories = CATEGORIES,
  defaultCategory = categories[0],
  eyebrow = 'EvolveX / Nutrition menu',
  title = 'The Side Table',
  subtitle = 'Fuel that fits your training. Every dish shows its protein, calories and weight up front.',
  className = '',
  fullWidth = false,
}) {
  const [category, setCategory] = useState(defaultCategory);
  const tabs = useMemo(() => [...categories, ALL], [categories]);

  const list = useMemo(
    () => (category === ALL ? dishes : dishes.filter((d) => d.category === category)),
    [dishes, category]
  );
  const featured = useMemo(() => list.find((d) => d.featured) || list[0], [list]);
  const rest = useMemo(() => list.filter((d) => d !== featured), [list, featured]);
  const badgeMap = useMemo(() => computeBadges(list), [list]);

  const topProtein = useMemo(() => (list.length ? list.reduce((a, b) => (b.protein > a.protein ? b : a)) : null), [list]);
  const quickest = useMemo(() => (list.length ? list.reduce((a, b) => (b.prepTime < a.prepTime ? b : a)) : null), [list]);

  const countFor = (c) => (c === ALL ? dishes.length : dishes.filter((d) => d.category === c).length);

  return (
    <section className={`evolvex-side-table${fullWidth ? ' est-full' : ''} ${className}`.trim()} aria-labelledby="est-title">
      <div className="est-ambient" aria-hidden="true" />

      <header className="est-head">
        <div className="est-eyebrow">{eyebrow}</div>
        <h2 id="est-title">{title}</h2>
        <p>{subtitle}</p>
      </header>

      <div className="est-pills" role="group" aria-label="Filter dishes by meal">
        {tabs.map((c) => (
          <button
            key={c}
            type="button"
            className={`est-pill${category === c ? ' is-on' : ''}`}
            aria-pressed={category === c}
            onClick={() => setCategory(c)}
          >
            {c}
            <span className="est-pill-count">{countFor(c)}</span>
          </button>
        ))}
      </div>

      <div key={category} className="est-stage" aria-live="polite">
        {featured ? (
          <>
            <div className="est-kicker">Featured · {category === ALL ? 'all meals' : category.toLowerCase()}</div>
            <FeaturedCard dish={featured} badges={badgeMap[featured.id] || []} />

            {rest.length > 0 && (
              <>
                <div className="est-divider">More from the side table</div>
                <div className="est-list">
                  {rest.map((d, i) => (
                    <DishRow key={d.id} dish={d} index={i} reverse={i % 2 === 0} badges={badgeMap[d.id] || []} />
                  ))}
                </div>
              </>
            )}

            {topProtein && quickest && list.length > 1 && (
              <aside className="est-note" aria-label="Pinned note">
                <div className="est-note-label">Pinned note</div>
                <p>
                  Most protein: {topProtein.name}, {topProtein.protein} g. Short on time? {quickest.name} takes {quickest.prepTime} minutes.
                </p>
              </aside>
            )}
          </>
        ) : (
          <p className="est-empty">No dishes in this category yet.</p>
        )}
      </div>
    </section>
  );
}
