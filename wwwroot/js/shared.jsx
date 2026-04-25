// shared.jsx — visual primitives shared by all three variants.

const PALETTE = {
  bg: 'oklch(0.992 0.002 250)',
  panel: '#ffffff',
  ink: 'oklch(0.20 0.01 250)',
  ink2: 'oklch(0.40 0.01 250)',
  ink3: 'oklch(0.58 0.008 250)',
  ink4: 'oklch(0.78 0.006 250)',
  rule: 'oklch(0.92 0.005 250)',
  ruleStrong: 'oklch(0.86 0.006 250)',
  // status with low saturation, professional
  okBg: 'oklch(0.96 0.04 150)',
  okFg: 'oklch(0.42 0.10 150)',
  okDot: 'oklch(0.62 0.13 150)',
  warnBg: 'oklch(0.97 0.06 85)',
  warnFg: 'oklch(0.48 0.13 75)',
  warnDot: 'oklch(0.72 0.16 80)',
  critBg: 'oklch(0.96 0.04 25)',
  critFg: 'oklch(0.50 0.18 25)',
  critDot: 'oklch(0.62 0.20 25)',
};

const FONT_UI = '"Inter", "Helvetica Neue", Helvetica, Arial, system-ui, sans-serif';
const FONT_MONO = '"JetBrains Mono", "SF Mono", Menlo, Consolas, monospace';

// Status dot — solid pill chip ------------------------------------------------
function StatusDot({ status, size = 8 }) {
  const c = status === 'crit' ? PALETTE.critDot : status === 'warn' ? PALETTE.warnDot : PALETTE.okDot;
  return (
    <span
      style={{
        display: 'inline-block', width: size, height: size, borderRadius: 999,
        background: c, flexShrink: 0,
        boxShadow: status === 'crit' ? `0 0 0 3px ${PALETTE.critDot}22` : 'none',
      }}
    />
  );
}

function StatusPill({ status, label }) {
  const map = {
    ok: [PALETTE.okBg, PALETTE.okFg],
    warn: [PALETTE.warnBg, PALETTE.warnFg],
    crit: [PALETTE.critBg, PALETTE.critFg],
  };
  const [bg, fg] = map[status];
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 6,
      padding: '3px 8px', borderRadius: 999,
      background: bg, color: fg,
      fontSize: '0.72em', fontWeight: 600, letterSpacing: '0.02em',
      textTransform: 'uppercase', whiteSpace: 'nowrap',
    }}>
      <StatusDot status={status} size={6} />
      {label}
    </span>
  );
}

// Inline sparkline ------------------------------------------------------------
function Sparkline({ values, status = 'ok', height = 28, width = 88, fill = false }) {
  if (!values || values.length === 0) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const w = width;
  const h = height;
  const step = w / (values.length - 1);
  const pts = values.map((v, i) => {
    const x = i * step;
    const y = h - 4 - ((v - min) / range) * (h - 8);
    return [x, y];
  });
  const d = pts.map((p, i) => (i === 0 ? `M${p[0]},${p[1]}` : `L${p[0]},${p[1]}`)).join(' ');
  const stroke = status === 'crit' ? PALETTE.critFg : status === 'warn' ? PALETTE.warnFg : PALETTE.ink2;
  return (
    <svg width={w} height={h} style={{ display: 'block', overflow: 'visible' }}>
      {fill && (
        <path
          d={`${d} L${w},${h} L0,${h} Z`}
          fill={stroke} opacity="0.10"
        />
      )}
      <path d={d} fill="none" stroke={stroke} strokeWidth="1.25" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={pts[pts.length - 1][0]} cy={pts[pts.length - 1][1]} r="2" fill={stroke} />
    </svg>
  );
}

// Bar — for intake progress ---------------------------------------------------
function ProgressBar({ value, max, status, height = 6 }) {
  const pct = Math.max(0, Math.min(1, value / max));
  const c = status === 'crit' ? PALETTE.critDot : status === 'warn' ? PALETTE.warnDot : PALETTE.okDot;
  return (
    <div style={{
      width: '100%', height, background: PALETTE.rule, borderRadius: 999,
      overflow: 'hidden', position: 'relative',
    }}>
      <div style={{
        width: `${pct * 100}%`, height: '100%', background: c,
        borderRadius: 999, transition: 'width .25s ease',
      }} />
    </div>
  );
}

// Larger sparkline / chart for the modal
function Chart({ values, status = 'ok', height = 90, width = 480, label, unit, band }) {
  if (!values || values.length === 0) return null;
  const min = Math.min(...values, band ? band[0] : Infinity);
  const max = Math.max(...values, band ? band[1] : -Infinity);
  const range = max - min || 1;
  const padX = 4;
  const w = width;
  const h = height;
  const innerW = w - padX * 2;
  const step = innerW / (values.length - 1);
  const pts = values.map((v, i) => {
    const x = padX + i * step;
    const y = h - 8 - ((v - min) / range) * (h - 16);
    return [x, y];
  });
  const d = pts.map((p, i) => (i === 0 ? `M${p[0]},${p[1]}` : `L${p[0]},${p[1]}`)).join(' ');
  const stroke = status === 'crit' ? PALETTE.critFg : status === 'warn' ? PALETTE.warnFg : PALETTE.ink;

  let bandRect = null;
  if (band) {
    const yTop = h - 8 - ((band[1] - min) / range) * (h - 16);
    const yBot = h - 8 - ((band[0] - min) / range) * (h - 16);
    bandRect = (
      <rect x={padX} y={yTop} width={innerW} height={Math.max(1, yBot - yTop)}
        fill={PALETTE.okDot} opacity="0.08" />
    );
  }

  // grid lines for each day if values length divides into 7
  const gridLines = [];
  if (values.length === 7 * 24 || values.length === 7) {
    const segs = values.length === 7 ? 7 : 7;
    for (let i = 1; i < segs; i++) {
      const x = padX + (innerW / segs) * i;
      gridLines.push(<line key={i} x1={x} x2={x} y1={4} y2={h - 4} stroke={PALETTE.rule} strokeDasharray="2 3" />);
    }
  }

  return (
    <svg width={w} height={h} style={{ display: 'block', overflow: 'visible' }}>
      {bandRect}
      {gridLines}
      <path
        d={`${d} L${pts[pts.length - 1][0]},${h - 4} L${pts[0][0]},${h - 4} Z`}
        fill={stroke} opacity="0.06"
      />
      <path d={d} fill="none" stroke={stroke} strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  );
}

// Tiny SVG icons --------------------------------------------------------------
const Icons = {
  thermo: (s = 14) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 14.76V4a2 2 0 1 0-4 0v10.76a4 4 0 1 0 4 0Z" />
    </svg>
  ),
  drop: (s = 14) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11Z" />
    </svg>
  ),
  cup: (s = 14) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 7h12v8a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4V7Z" />
      <path d="M17 9h2a2 2 0 0 1 2 2v1a2 2 0 0 1-2 2h-2" />
    </svg>
  ),
  bell: (s = 14) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8" />
      <path d="M10 21a2 2 0 0 0 4 0" />
    </svg>
  ),
  search: (s = 14) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  ),
  close: (s = 14) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 6l12 12M6 18 18 6" />
    </svg>
  ),
  check: (s = 14) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12l5 5 9-11" />
    </svg>
  ),
  plus: (s = 14) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 5v14M5 12h14" />
    </svg>
  ),
  user: (s = 14) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c1-4 4.5-6 8-6s7 2 8 6" />
    </svg>
  ),
};

// Initials avatar -------------------------------------------------------------
function Initials({ first, last, size = 28 }) {
  const i = (first[0] + last[0]).toUpperCase();
  return (
    <div style={{
      width: size, height: size, borderRadius: 999,
      background: 'oklch(0.94 0.01 250)', color: PALETTE.ink2,
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
      fontSize: size * 0.4, fontWeight: 600, letterSpacing: '0.02em',
      flexShrink: 0,
    }}>{i}</div>
  );
}

Object.assign(window, {
  PALETTE, FONT_UI, FONT_MONO,
  StatusDot, StatusPill, Sparkline, ProgressBar, Chart, Icons, Initials,
});
