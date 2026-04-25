// app.jsx — wires variants into a DesignCanvas with shared state.

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "accent": "#4f55b5",
  "fontScale": 1
}/*EDITMODE-END*/;

function App() {
  const [tweaks, setTweak] = useTweaks(TWEAK_DEFAULTS);
  const [residents, setResidents] = React.useState(() => window.buildResidents());
  const [open, setOpen] = React.useState(null); // resident id
  const [locale, setLocale] = React.useState('de');
  const [search, setSearch] = React.useState('');
  const [filter, setFilter] = React.useState({ floor: 'all', status: 'all' });

  const t = { ...window.I18N[locale], locale };
  const updateResident = (next) => {
    setResidents(rs => rs.map(r => r.id === next.id ? next : r));
  };
  const openResident = open ? residents.find(r => r.id === open) : null;

  // Apply accent + font scale to root css var so children pick it up via var(--accent)
  React.useEffect(() => {
    document.documentElement.style.setProperty('--accent', tweaks.accent);
    document.documentElement.style.fontSize = `${16 * tweaks.fontScale}px`;
  }, [tweaks.accent, tweaks.fontScale]);

  const sharedProps = { residents, onOpen: (r) => setOpen(r.id), search, filter, t };

  // Each variant gets its own toolbar inside the artboard so it feels like
  // a real, self-contained product.
  const wrap = (variantNode) => (
    <div style={{
      width: '100%', height: '100%',
      display: 'flex', flexDirection: 'column',
      background: PALETTE.panel, color: PALETTE.ink,
      fontFamily: FONT_UI,
    }}>
      <Toolbar t={t} locale={locale} setLocale={setLocale}
        search={search} setSearch={setSearch}
        filter={filter} setFilter={setFilter}
        residents={residents} />
      <div style={{ flex: 1, overflow: 'auto' }}>{variantNode}</div>
    </div>
  );

  return (
    <React.Fragment>
      <div style={{ position: 'fixed', inset: 0, display: 'flex', flexDirection: 'column' }}>
        {wrap(<VariantGrid {...sharedProps} />)}
      </div>

      {openResident && (
        <DetailModal
          resident={openResident}
          onClose={() => setOpen(null)}
          onUpdate={updateResident}
          t={t}
        />
      )}

      <TweaksPanel>
        <TweakSection label={t.locale === 'de' ? 'Branding' : 'Branding'} />
        <TweakColor label={t.locale === 'de' ? 'Akzentfarbe' : 'Accent color'}
          value={tweaks.accent}
          onChange={(v) => setTweak('accent', v)} />
        <TweakSection label={t.locale === 'de' ? 'Lesbarkeit' : 'Legibility'} />
        <TweakSlider label={t.locale === 'de' ? 'Schriftgröße' : 'Font scale'}
          value={tweaks.fontScale} min={0.85} max={1.4} step={0.05}
          onChange={(v) => setTweak('fontScale', v)}
          format={(v) => `${Math.round(v * 100)}%`} />
      </TweaksPanel>
    </React.Fragment>
  );
}

// ─── Top toolbar ─────────────────────────────────────────────────────────
function Toolbar({ t, locale, setLocale, search, setSearch, filter, setFilter, residents }) {
  const counts = { ok: 0, warn: 0, crit: 0 };
  residents.forEach(r => counts[window.residentStatus(r).overall]++);
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 14,
      padding: '12px 18px',
      borderBottom: `1px solid ${PALETTE.rule}`,
      background: PALETTE.panel,
      flexShrink: 0,
    }}>
      <div>
        <div style={{ fontSize: 14, fontWeight: 600, color: PALETTE.ink, letterSpacing: '-0.01em' }}>
          {t.app_title}
        </div>
        <div style={{ fontSize: 11, color: PALETTE.ink3, fontFamily: FONT_MONO }}>
          {t.app_subtitle}
        </div>
      </div>

      {/* Alarm summary */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginLeft: 16,
        padding: '6px 12px', borderRadius: 999, background: PALETTE.bg }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5,
          fontSize: 11.5, fontFamily: FONT_MONO, color: PALETTE.critFg, fontWeight: 600 }}>
          <span style={{ width: 7, height: 7, borderRadius: 99, background: PALETTE.critDot }}/>
          {counts.crit}
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5,
          fontSize: 11.5, fontFamily: FONT_MONO, color: PALETTE.warnFg, fontWeight: 600 }}>
          <span style={{ width: 7, height: 7, borderRadius: 99, background: PALETTE.warnDot }}/>
          {counts.warn}
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5,
          fontSize: 11.5, fontFamily: FONT_MONO, color: PALETTE.ink3, fontWeight: 500 }}>
          <span style={{ width: 7, height: 7, borderRadius: 99, background: PALETTE.okDot }}/>
          {counts.ok}
        </span>
      </div>

      <div style={{ flex: 1 }} />

      {/* Search */}
      <label style={{
        display: 'inline-flex', alignItems: 'center', gap: 6,
        padding: '7px 10px', border: `1px solid ${PALETTE.rule}`,
        borderRadius: 7, background: PALETTE.bg, minWidth: 180,
      }}>
        <span style={{ color: PALETTE.ink3 }}>{Icons.search(13)}</span>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t.search}
          style={{
            border: 'none', background: 'transparent', outline: 'none',
            fontFamily: 'inherit', fontSize: 12.5, color: PALETTE.ink, width: '100%',
          }}
        />
      </label>

      {/* Floor filter */}
      <Segmented value={filter.floor} onChange={(v) => setFilter({ ...filter, floor: v })}
        options={[
          { value: 'all', label: t.filter_all },
          { value: 1, label: '1' },
          { value: 2, label: '2' },
        ]} />

      {/* Status filter */}
      <Segmented value={filter.status} onChange={(v) => setFilter({ ...filter, status: v })}
        options={[
          { value: 'all', label: t.filter_all },
          { value: 'crit', label: t.crit, dot: PALETTE.critDot },
          { value: 'warn', label: t.warn, dot: PALETTE.warnDot },
          { value: 'ok', label: t.ok, dot: PALETTE.okDot },
        ]} />

      {/* Locale toggle */}
      <Segmented value={locale} onChange={setLocale}
        options={[{ value: 'de', label: 'DE' }, { value: 'en', label: 'EN' }]} />
    </div>
  );
}

function Segmented({ value, onChange, options }) {
  return (
    <div style={{
      display: 'inline-flex', padding: 2, gap: 1,
      border: `1px solid ${PALETTE.rule}`, borderRadius: 7, background: PALETTE.bg,
    }}>
      {options.map(o => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          style={{
            padding: '5px 10px', fontSize: 11.5, fontWeight: 500,
            background: value === o.value ? PALETTE.panel : 'transparent',
            color: value === o.value ? PALETTE.ink : PALETTE.ink3,
            border: 'none', borderRadius: 5, cursor: 'pointer',
            fontFamily: 'inherit',
            boxShadow: value === o.value ? '0 1px 2px rgba(0,0,0,0.04)' : 'none',
            display: 'inline-flex', alignItems: 'center', gap: 5,
          }}
        >
          {o.dot && <span style={{ width: 6, height: 6, borderRadius: 99, background: o.dot }}/>}
          {o.label}
        </button>
      ))}
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
