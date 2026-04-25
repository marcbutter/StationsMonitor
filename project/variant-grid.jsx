// variant-grid.jsx — Dense grid: every resident as a card, fills full area.

function VariantGrid({ residents, onOpen, search, filter, t }) {
  const list = filterResidents(residents, search, filter);
  return (
    <div style={{
      padding: 18,
      display: 'grid',
      gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
      gridAutoRows: '1fr',
      gap: 12,
      background: PALETTE.bg,
      height: '100%',
      boxSizing: 'border-box',
    }}>
      {list.map(r => <ResidentCard key={r.id} r={r} onOpen={onOpen} t={t} />)}
      {list.length === 0 && (
        <div style={{
          gridColumn: '1 / -1', padding: 60, textAlign: 'center',
          color: PALETTE.ink3, fontSize: 13,
        }}>
          {t.locale === 'de' ? 'Keine Bewohner gefunden.' : 'No residents match.'}
        </div>
      )}
    </div>
  );
}

function ResidentCard({ r, onOpen, t }) {
  const status = window.residentStatus(r);

  return (
    <button
      onClick={() => onOpen(r)}
      style={{
        textAlign: 'left',
        position: 'relative',
        background: PALETTE.panel,
        border: `1px solid ${PALETTE.rule}`,
        borderRadius: 10,
        padding: '18px 18px 16px',
        cursor: 'pointer',
        fontFamily: 'inherit',
        transition: 'box-shadow .15s, border-color .15s',
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        minHeight: 0,
        boxSizing: 'border-box',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.boxShadow = '0 4px 14px rgba(20,30,50,.06)';
        e.currentTarget.style.borderColor = PALETTE.ruleStrong;
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.boxShadow = 'none';
        e.currentTarget.style.borderColor = PALETTE.rule;
      }}
    >
      {/* HEAD — name + room */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
        <Portrait id={r.id} first={r.first} last={r.last} gender={r.gender} size={48} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{
            fontSize: 17, fontWeight: 600, color: PALETTE.ink,
            letterSpacing: '-0.01em',
            whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
            lineHeight: 1.2,
          }}>
            {r.first} {r.last}
          </div>
          <div style={{
            fontFamily: FONT_MONO, fontSize: 12, color: PALETTE.ink3,
            letterSpacing: '0.02em', marginTop: 2,
          }}>{t.room} {r.room} · {t.floor} {r.floor}</div>
        </div>
        <StatusDot status={status.overall} size={11} />
      </div>

      {/* TEMP — large value, sparkline fills width */}
      <div style={{
        flex: 1, minHeight: 0,
        display: 'flex', flexDirection: 'column', justifyContent: 'center',
        marginTop: 14, paddingTop: 14, borderTop: `1px solid ${PALETTE.rule}`,
      }}>
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          marginBottom: 8,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: PALETTE.ink3 }}>
            {Icons.thermo(14)}
            <span style={{ fontSize: 11, letterSpacing: '0.06em',
              textTransform: 'uppercase', fontWeight: 600 }}>{t.temp}</span>
          </div>
          <div style={{
            fontFamily: FONT_MONO, fontSize: 26, fontWeight: 500,
            color: status.temp === 'ok' ? PALETTE.ink : status.temp === 'warn' ? PALETTE.warnFg : PALETTE.critFg,
            letterSpacing: '-0.02em', lineHeight: 1,
          }}>
            {r.temp.toFixed(1)}<span style={{ fontSize: 14, color: PALETTE.ink3, marginLeft: 2 }}>°C</span>
          </div>
        </div>
        <FlexSparkline values={r.tempSeries.slice(-48)} status={status.temp} />
      </div>

      {/* INTAKE — progress bar with big numbers */}
      <div style={{
        paddingTop: 14, borderTop: `1px solid ${PALETTE.rule}`,
        flexShrink: 0,
      }}>
        <div style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'baseline',
          marginBottom: 8,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: PALETTE.ink3 }}>
            {Icons.cup(14)}
            <span style={{ fontSize: 11, letterSpacing: '0.06em',
              textTransform: 'uppercase', fontWeight: 600 }}>{t.intake}</span>
          </div>
          <div style={{
            fontFamily: FONT_MONO, fontSize: 15,
            color: status.intake === 'ok' ? PALETTE.ink : status.intake === 'warn' ? PALETTE.warnFg : PALETTE.critFg,
            letterSpacing: '-0.01em',
          }}>
            <strong style={{ fontWeight: 600 }}>{r.intake}</strong>
            <span style={{ color: PALETTE.ink4, fontSize: 12 }}> / {r.target} {t.ml}</span>
          </div>
        </div>
        <ProgressBar value={r.intake} max={r.target} status={status.intake} height={8} />
      </div>
    </button>
  );
}

// Sparkline that scales to its container width via SVG viewBox + 100% width.
function FlexSparkline({ values, status }) {
  if (!values || values.length === 0) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const W = 200, H = 36;
  const step = W / (values.length - 1);
  const pts = values.map((v, i) => {
    const x = i * step;
    const y = H - 3 - ((v - min) / range) * (H - 6);
    return [x, y];
  });
  const d = pts.map((p, i) => (i === 0 ? `M${p[0]},${p[1]}` : `L${p[0]},${p[1]}`)).join(' ');
  const stroke = status === 'crit' ? PALETTE.critFg : status === 'warn' ? PALETTE.warnFg : PALETTE.ink2;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none"
      width="100%" height="36" style={{ display: 'block' }}>
      <path d={`${d} L${W},${H} L0,${H} Z`} fill={stroke} opacity="0.10" />
      <path d={d} fill="none" stroke={stroke} strokeWidth="1.25"
        strokeLinejoin="round" strokeLinecap="round"
        vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

// Portrait — illustrated senior portrait as inline SVG.
// Reads clearly as an elderly person (gray/white hair, glasses, age lines)
// and varies per id so each card looks like a different individual.
// Deterministic by id; gender-aware.

const SKIN_TONES = ['#f3d5b5', '#e7c39a', '#d8b18a', '#c9a07a', '#bb8e6a'];
const HAIR_COLORS = ['#e9e9ea', '#d6d3cd', '#bdb7af', '#a39d96', '#cfcdc8']; // grays/whites
const SHIRT_COLORS = ['#7e8aa3', '#9b8aa1', '#7d9d8b', '#a89c84', '#8d8d8d', '#a07c7c'];

function Portrait({ id, first, last, gender, size = 40 }) {
  const num = (parseInt(String(id).replace(/\D/g, ''), 10) || 1);
  // Deterministic pseudo-random offsets
  const skin = SKIN_TONES[num % SKIN_TONES.length];
  const hair = HAIR_COLORS[(num * 3) % HAIR_COLORS.length];
  const shirt = SHIRT_COLORS[(num * 5) % SHIRT_COLORS.length];
  const glasses = num % 2 === 0;
  const isM = gender === 'm';
  const bald = isM && num % 3 === 0; // some bald men
  const bun = !isM && num % 3 === 0; // some women with bun

  return (
    <svg width={size} height={size} viewBox="0 0 64 64"
      style={{
        borderRadius: 999, flexShrink: 0,
        background: '#eef0f3',
        border: '1px solid oklch(0.92 0.005 250)',
      }}
      role="img" aria-label={`${first} ${last}`}
    >
      {/* background */}
      <rect width="64" height="64" fill="#eef0f3" />
      {/* shoulders / shirt */}
      <ellipse cx="32" cy="62" rx="26" ry="14" fill={shirt} />
      <path d="M14 60 Q32 48 50 60 L50 64 L14 64 Z" fill={shirt} />
      {/* collar */}
      <path d="M26 52 L32 58 L38 52" stroke="rgba(0,0,0,0.15)" strokeWidth="0.8" fill="none" />
      {/* neck */}
      <rect x="28" y="42" width="8" height="8" fill={skin} />
      {/* head */}
      <ellipse cx="32" cy="30" rx="14" ry="16" fill={skin} />
      {/* ears */}
      <ellipse cx="18" cy="32" rx="2" ry="3" fill={skin} />
      <ellipse cx="46" cy="32" rx="2" ry="3" fill={skin} />
      {/* hair */}
      {!bald && !bun && (
        isM ? (
          // short side-parted gray hair
          <path d="M19 22 Q22 14 32 14 Q42 14 45 22 Q44 18 38 17 Q34 19 28 19 Q22 19 19 22 Z" fill={hair} />
        ) : (
          // soft gray waves
          <path d="M18 26 Q18 14 32 13 Q46 14 46 26 Q43 20 38 19 Q35 21 32 21 Q29 21 26 19 Q21 20 18 26 Z" fill={hair} />
        )
      )}
      {bald && (
        // ring of hair on the sides
        <path d="M18 30 Q18 24 22 22 Q22 26 22 30 Z M46 30 Q46 24 42 22 Q42 26 42 30 Z" fill={hair} />
      )}
      {bun && (
        <React.Fragment>
          <circle cx="32" cy="11" r="5" fill={hair} />
          <path d="M19 26 Q19 16 32 15 Q45 16 45 26 Q42 22 38 21 Q34 22 32 22 Q30 22 26 21 Q22 22 19 26 Z" fill={hair} />
        </React.Fragment>
      )}
      {/* eyebrows (gray) */}
      <path d="M22 27 Q25 25 28 27" stroke="#9a9590" strokeWidth="1.2" fill="none" strokeLinecap="round" />
      <path d="M36 27 Q39 25 42 27" stroke="#9a9590" strokeWidth="1.2" fill="none" strokeLinecap="round" />
      {/* eyes */}
      <circle cx="25" cy="31" r="1.3" fill="#3a3a3a" />
      <circle cx="39" cy="31" r="1.3" fill="#3a3a3a" />
      {/* under-eye / age lines */}
      <path d="M22 33 Q25 34 28 33" stroke="rgba(0,0,0,0.18)" strokeWidth="0.6" fill="none" />
      <path d="M36 33 Q39 34 42 33" stroke="rgba(0,0,0,0.18)" strokeWidth="0.6" fill="none" />
      {/* nasolabial fold / wrinkle */}
      <path d="M28 38 Q26 40 27 42" stroke="rgba(0,0,0,0.15)" strokeWidth="0.6" fill="none" />
      <path d="M36 38 Q38 40 37 42" stroke="rgba(0,0,0,0.15)" strokeWidth="0.6" fill="none" />
      {/* glasses */}
      {glasses && (
        <g stroke="#444" strokeWidth="1" fill="none">
          <circle cx="25" cy="31" r="4" />
          <circle cx="39" cy="31" r="4" />
          <path d="M29 31 L35 31" />
          <path d="M21 31 L19 30" />
          <path d="M43 31 L45 30" />
        </g>
      )}
      {/* mouth */}
      <path d="M28 40 Q32 42 36 40" stroke="#7a4a3a" strokeWidth="1.1" fill="none" strokeLinecap="round" />
      {/* mustache for some men */}
      {isM && num % 4 === 0 && (
        <path d="M27 39 Q32 41 37 39 Q35 38 32 38 Q29 38 27 39 Z" fill="#8a8580" />
      )}
    </svg>
  );
}

Object.assign(window, { Portrait });

function filterResidents(residents, search, filter) {
  return residents.filter(r => {
    if (search) {
      const q = search.toLowerCase();
      const name = `${r.first} ${r.last} ${r.room}`.toLowerCase();
      if (!name.includes(q)) return false;
    }
    if (filter.floor !== 'all' && r.floor !== filter.floor) return false;
    if (filter.status !== 'all') {
      const s = window.residentStatus(r).overall;
      if (s !== filter.status) return false;
    }
    return true;
  });
}

Object.assign(window, { VariantGrid, filterResidents });
