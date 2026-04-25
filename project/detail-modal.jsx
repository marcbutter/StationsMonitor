// detail-modal.jsx — full-bleed bottom sheet / centered modal for one resident.
// Shared by all variants. Uses window.PALETTE, Icons, Chart, etc.

function DetailModal({ resident, onClose, onUpdate, t }) {
  const [tab, setTab] = React.useState('overview');
  const [intakeAdd, setIntakeAdd] = React.useState(200);
  const [noteText, setNoteText] = React.useState('');
  const [thresholds, setThresholds] = React.useState(resident.thresholds);

  React.useEffect(() => {
    setThresholds(resident.thresholds);
  }, [resident.id]);

  const status = window.residentStatus(resident);
  const tempBand = [thresholds.tempMin, thresholds.tempMax];

  // Build daily-averaged temp (24*7 → 7)
  const tempDaily = [];
  for (let d = 0; d < 7; d++) {
    const slice = (arr) => arr.slice(d * 24, (d + 1) * 24);
    const avg = (a) => a.reduce((s, x) => s + x, 0) / a.length;
    tempDaily.push(+avg(slice(resident.tempSeries)).toFixed(1));
  }

  const tabBtn = (id, label) => (
    <button
      key={id}
      onClick={() => setTab(id)}
      style={{
        padding: '8px 0', marginRight: 24,
        background: 'none', border: 'none', cursor: 'pointer',
        fontFamily: 'inherit', fontSize: 13, fontWeight: 500,
        color: tab === id ? PALETTE.ink : PALETTE.ink3,
        borderBottom: tab === id ? `2px solid ${PALETTE.ink}` : '2px solid transparent',
        marginBottom: -1,
      }}
    >{label}</button>
  );

  const handleAck = (key) => {
    onUpdate({ ...resident, acknowledged: { ...resident.acknowledged, [key]: true } });
  };

  const addIntake = () => {
    const newIntake = resident.intake + intakeAdd;
    onUpdate({ ...resident, intake: newIntake });
  };

  const addNote = () => {
    if (!noteText.trim()) return;
    onUpdate({
      ...resident,
      notes: [{ when: new Date(), who: 'Du', text: noteText.trim() }, ...resident.notes],
    });
    setNoteText('');
  };

  const saveThresholds = () => {
    onUpdate({ ...resident, thresholds });
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 100,
        background: 'oklch(0.20 0.01 250 / 0.32)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: 24, backdropFilter: 'blur(2px)',
        animation: 'modalFade 180ms ease',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: PALETTE.panel,
          borderRadius: 14,
          width: '100%', maxWidth: 880, maxHeight: '92vh',
          display: 'flex', flexDirection: 'column',
          boxShadow: '0 24px 60px rgba(20,30,50,0.18), 0 2px 6px rgba(0,0,0,0.04)',
          border: `1px solid ${PALETTE.rule}`,
          overflow: 'hidden',
          animation: 'modalIn 200ms cubic-bezier(.2,.7,.3,1)',
        }}
      >
        {/* Header */}
        <div style={{
          padding: '20px 28px 16px',
          display: 'flex', alignItems: 'flex-start', gap: 16,
          borderBottom: `1px solid ${PALETTE.rule}`,
        }}>
          <Portrait id={resident.id} first={resident.first} last={resident.last} gender={resident.gender} size={48} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h2 style={{
                margin: 0, fontSize: 20, fontWeight: 600, letterSpacing: '-0.01em',
                color: PALETTE.ink,
              }}>{resident.first} {resident.last}</h2>
              <StatusPill status={status.overall} label={
                status.overall === 'crit' ? t.crit : status.overall === 'warn' ? t.warn : t.ok
              } />
            </div>
            <div style={{
              marginTop: 4, fontSize: 12.5, color: PALETTE.ink3,
              display: 'flex', gap: 14, fontFamily: FONT_MONO,
            }}>
              <span>{t.room} {resident.room}</span>
              <span>{t.floor} {resident.floor}</span>
              <span>{resident.age} {t.locale === 'de' ? 'J.' : 'yrs'}</span>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label={t.close}
            style={{
              background: 'transparent', border: 'none', cursor: 'pointer',
              padding: 8, color: PALETTE.ink3, borderRadius: 8,
              display: 'flex', alignItems: 'center',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = PALETTE.bg)}
            onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
          >{Icons.close(16)}</button>
        </div>

        {/* Tabs */}
        <div style={{
          padding: '0 28px',
          borderBottom: `1px solid ${PALETTE.rule}`,
          display: 'flex',
        }}>
          {tabBtn('overview', t.overview)}
          {tabBtn('trends', t.trends)}
          {tabBtn('notes', t.notes)}
          {tabBtn('thresholds', t.thresholds)}
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px 28px' }}>
          {tab === 'overview' && (
            <OverviewTab resident={resident} status={status} t={t}
              intakeAdd={intakeAdd} setIntakeAdd={setIntakeAdd}
              addIntake={addIntake} handleAck={handleAck} />
          )}
          {tab === 'trends' && (
            <TrendsTab resident={resident} tempDaily={tempDaily}
              tempBand={tempBand} status={status} t={t} />
          )}
          {tab === 'notes' && (
            <NotesTab resident={resident} t={t}
              noteText={noteText} setNoteText={setNoteText} addNote={addNote} />
          )}
          {tab === 'thresholds' && (
            <ThresholdsTab thresholds={thresholds} setThresholds={setThresholds}
              saveThresholds={saveThresholds} t={t} />
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Overview tab ─────────────────────────────────────────────────────────
function OverviewTab({ resident, status, t, intakeAdd, setIntakeAdd, addIntake, handleAck }) {
  const intakePct = Math.min(1, resident.intake / resident.target);
  const cell = (label, value, unit, st, ackKey) => (
    <div style={{
      padding: 18, borderRadius: 10, border: `1px solid ${PALETTE.rule}`,
      background: PALETTE.panel,
    }}>
      <div style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        marginBottom: 10,
      }}>
        <span style={{ fontSize: 11.5, fontWeight: 600, letterSpacing: '0.06em',
          textTransform: 'uppercase', color: PALETTE.ink3 }}>{label}</span>
        <StatusPill status={st} label={st === 'crit' ? t.crit : st === 'warn' ? t.warn : t.ok} />
      </div>
      <div style={{
        fontFamily: FONT_MONO, fontSize: 30, fontWeight: 500,
        letterSpacing: '-0.01em', color: PALETTE.ink, lineHeight: 1,
      }}>
        {value}<span style={{ fontSize: 14, color: PALETTE.ink3, marginLeft: 4 }}>{unit}</span>
      </div>
      {st !== 'ok' && !resident.acknowledged[ackKey] && (
        <button
          onClick={() => handleAck(ackKey)}
          style={{
            marginTop: 12, padding: '6px 10px', fontSize: 11.5, fontWeight: 500,
            background: 'transparent', border: `1px solid ${PALETTE.ruleStrong}`,
            color: PALETTE.ink2, borderRadius: 6, cursor: 'pointer',
            display: 'inline-flex', alignItems: 'center', gap: 6,
            fontFamily: 'inherit',
          }}
        >{Icons.check(12)} {t.acknowledge}</button>
      )}
      {resident.acknowledged[ackKey] && (
        <span style={{
          marginTop: 12, display: 'inline-flex', alignItems: 'center', gap: 6,
          fontSize: 11.5, color: PALETTE.ink3,
        }}>{Icons.check(12)} {t.acknowledged}</span>
      )}
    </div>
  );
  return (
    <div>
      <div style={{
        display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginBottom: 24,
      }}>
        {cell(t.temp, resident.temp.toFixed(1), '°C', status.temp, 'temp')}
        <div style={{
          padding: 18, borderRadius: 10, border: `1px solid ${PALETTE.rule}`,
          background: PALETTE.panel,
        }}>
          <div style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            marginBottom: 10,
          }}>
            <span style={{ fontSize: 11.5, fontWeight: 600, letterSpacing: '0.06em',
              textTransform: 'uppercase', color: PALETTE.ink3 }}>{t.intake_today}</span>
            <StatusPill status={status.intake} label={
              status.intake === 'crit' ? t.crit : status.intake === 'warn' ? t.warn : t.ok
            } />
          </div>
          <div style={{
            fontFamily: FONT_MONO, fontSize: 30, fontWeight: 500,
            letterSpacing: '-0.01em', color: PALETTE.ink, lineHeight: 1,
            display: 'flex', alignItems: 'baseline', gap: 4,
          }}>
            {resident.intake}
            <span style={{ fontSize: 14, color: PALETTE.ink3 }}>{t.ml}</span>
            <span style={{ fontSize: 14, color: PALETTE.ink4, marginLeft: 'auto', fontFamily: FONT_MONO }}>
              / {resident.target}
            </span>
          </div>
          <div style={{ marginTop: 12 }}>
            <ProgressBar value={resident.intake} max={resident.target} status={status.intake} />
          </div>
        </div>
      </div>

      {/* Intake quick-add */}
      <div style={{
        padding: 18, borderRadius: 10, border: `1px solid ${PALETTE.rule}`,
        background: PALETTE.bg,
      }}>
        <div style={{ fontSize: 11.5, fontWeight: 600, letterSpacing: '0.06em',
          textTransform: 'uppercase', color: PALETTE.ink3, marginBottom: 10 }}>
          {t.add_intake}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {[100, 200, 250, 500].map(v => (
            <button
              key={v}
              onClick={() => setIntakeAdd(v)}
              style={{
                padding: '8px 14px', fontSize: 13, fontWeight: 500,
                background: intakeAdd === v ? PALETTE.ink : PALETTE.panel,
                color: intakeAdd === v ? PALETTE.panel : PALETTE.ink2,
                border: `1px solid ${intakeAdd === v ? PALETTE.ink : PALETTE.ruleStrong}`,
                borderRadius: 6, cursor: 'pointer', fontFamily: FONT_MONO,
              }}
            >+{v} {t.ml}</button>
          ))}
          <div style={{ flex: 1 }} />
          <button
            onClick={addIntake}
            style={{
              padding: '8px 16px', fontSize: 13, fontWeight: 500,
              background: 'var(--accent, oklch(0.55 0.15 250))', color: '#fff',
              border: 'none', borderRadius: 6, cursor: 'pointer',
              display: 'inline-flex', alignItems: 'center', gap: 6,
              fontFamily: 'inherit',
            }}
          >{Icons.plus(13)} {t.add}</button>
        </div>
      </div>
    </div>
  );
}

// ─── Trends tab ──────────────────────────────────────────────────────────
function TrendsTab({ resident, tempDaily, tempBand, status, t }) {
  const dayLabel = (i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    return d.toLocaleDateString(t.locale === 'de' ? 'de-DE' : 'en-GB', { weekday: 'short' });
  };
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <ChartBlock
        title={t.temp} unit="°C" values={tempDaily} band={tempBand} status={status.temp}
        dayLabels={[0,1,2,3,4,5,6].map(dayLabel)} />
      <ChartBlock
        title={t.intake} unit={t.ml} values={resident.intakeSeries} target={resident.target} status={status.intake}
        dayLabels={[0,1,2,3,4,5,6].map(dayLabel)} bars />
    </div>
  );
}

function ChartBlock({ title, unit, values, band, target, status, dayLabels, bars }) {
  const max = Math.max(...values, target || 0);
  const min = bars ? 0 : Math.min(...values);
  return (
    <div>
      <div style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'baseline',
        marginBottom: 12,
      }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: PALETTE.ink }}>{title}</div>
        <div style={{ fontFamily: FONT_MONO, fontSize: 11.5, color: PALETTE.ink3 }}>
          {bars ? `${values[values.length-1]} ${unit} · / ${target}` : `${values[values.length-1]}${unit} · ↦ ${min}–${max}${unit}`}
        </div>
      </div>
      {bars ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 6, height: 90 }}>
          {values.map((v, i) => {
            const pct = v / target;
            const st = pct < 0.5 ? 'crit' : pct < 0.8 ? 'warn' : 'ok';
            const color = st === 'crit' ? PALETTE.critDot : st === 'warn' ? PALETTE.warnDot : PALETTE.okDot;
            return (
              <div key={i} style={{
                display: 'flex', flexDirection: 'column', alignItems: 'stretch',
                justifyContent: 'flex-end', position: 'relative',
              }}>
                <div style={{
                  position: 'absolute', top: 0, left: 0, right: 0, bottom: 18,
                  borderTop: `1px dashed ${PALETTE.rule}`,
                }}>
                  <div style={{
                    position: 'absolute', bottom: 0, left: 0, right: 0,
                    height: `${Math.min(100, pct * 100)}%`, background: color, opacity: 0.85,
                    borderRadius: '2px 2px 0 0',
                  }} />
                </div>
                <div style={{
                  fontSize: 10.5, fontFamily: FONT_MONO, color: PALETTE.ink3,
                  textAlign: 'center', marginTop: 4,
                }}>{dayLabels[i]}</div>
              </div>
            );
          })}
        </div>
      ) : (
        <div>
          <Chart values={values} status={status} band={band} width={780} height={100} />
          <div style={{
            display: 'grid', gridTemplateColumns: 'repeat(7,1fr)',
            fontSize: 10.5, fontFamily: FONT_MONO, color: PALETTE.ink3,
            marginTop: 4,
          }}>
            {dayLabels.map((d, i) => <div key={i} style={{ textAlign: 'center' }}>{d}</div>)}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Notes tab ───────────────────────────────────────────────────────────
function NotesTab({ resident, t, noteText, setNoteText, addNote }) {
  return (
    <div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 18 }}>
        <textarea
          value={noteText}
          onChange={(e) => setNoteText(e.target.value)}
          placeholder={t.note_placeholder}
          rows={3}
          style={{
            width: '100%', padding: 12, fontSize: 13, fontFamily: 'inherit',
            border: `1px solid ${PALETTE.rule}`, borderRadius: 8,
            resize: 'vertical', color: PALETTE.ink, background: PALETTE.panel,
            outline: 'none', boxSizing: 'border-box',
          }}
          onFocus={(e) => (e.target.style.borderColor = PALETTE.ink2)}
          onBlur={(e) => (e.target.style.borderColor = PALETTE.rule)}
        />
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button
            onClick={addNote}
            disabled={!noteText.trim()}
            style={{
              padding: '8px 16px', fontSize: 13, fontWeight: 500,
              background: noteText.trim() ? 'var(--accent, oklch(0.55 0.15 250))' : PALETTE.rule,
              color: noteText.trim() ? '#fff' : PALETTE.ink3,
              border: 'none', borderRadius: 6,
              cursor: noteText.trim() ? 'pointer' : 'not-allowed',
              fontFamily: 'inherit',
            }}
          >{t.write}</button>
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {resident.notes.length === 0 && (
          <div style={{ fontSize: 13, color: PALETTE.ink3, fontStyle: 'italic',
            padding: '24px 0', textAlign: 'center' }}>
            {t.locale === 'de' ? 'Noch keine Notizen.' : 'No notes yet.'}
          </div>
        )}
        {resident.notes.map((n, i) => (
          <div key={i} style={{
            padding: 14, borderRadius: 8, background: PALETTE.bg,
            border: `1px solid ${PALETTE.rule}`,
          }}>
            <div style={{
              display: 'flex', justifyContent: 'space-between',
              fontSize: 11, color: PALETTE.ink3, fontFamily: FONT_MONO, marginBottom: 6,
            }}>
              <span>{n.who}</span>
              <span>{n.when.toLocaleDateString(t.locale === 'de' ? 'de-DE' : 'en-GB', {
                day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
              })}</span>
            </div>
            <div style={{ fontSize: 13.5, color: PALETTE.ink, lineHeight: 1.5 }}>{n.text}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Thresholds tab ──────────────────────────────────────────────────────
function ThresholdsTab({ thresholds, setThresholds, saveThresholds, t }) {
  const row = (label, key, min, max, step, unit) => (
    <div style={{
      display: 'grid', gridTemplateColumns: '1fr auto', gap: 14, alignItems: 'center',
      padding: '14px 0', borderBottom: `1px solid ${PALETTE.rule}`,
    }}>
      <div style={{ fontSize: 13, color: PALETTE.ink }}>{label}</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <input
          type="number" value={thresholds[key]} step={step} min={min} max={max}
          onChange={(e) => setThresholds({ ...thresholds, [key]: +e.target.value })}
          style={{
            width: 80, padding: '6px 8px', fontSize: 13, fontFamily: FONT_MONO,
            border: `1px solid ${PALETTE.rule}`, borderRadius: 6,
            color: PALETTE.ink, background: PALETTE.panel, textAlign: 'right',
          }}
        />
        <span style={{ fontSize: 12, color: PALETTE.ink3, fontFamily: FONT_MONO,
          minWidth: 24 }}>{unit}</span>
      </div>
    </div>
  );
  return (
    <div>
      <div style={{ fontSize: 12, color: PALETTE.ink3, marginBottom: 8 }}>
        {t.temp_range}
      </div>
      {row(t.locale === 'de' ? 'Minimum' : 'Min', 'tempMin', 14, 30, 0.5, '°C')}
      {row(t.locale === 'de' ? 'Maximum' : 'Max', 'tempMax', 16, 32, 0.5, '°C')}
      <div style={{ fontSize: 12, color: PALETTE.ink3, margin: '20px 0 8px' }}>
        {t.target_intake}
      </div>
      {row(t.intake, 'intakeTarget', 800, 3000, 50, t.ml)}
      <div style={{ marginTop: 20, display: 'flex', justifyContent: 'flex-end' }}>
        <button
          onClick={saveThresholds}
          style={{
            padding: '9px 18px', fontSize: 13, fontWeight: 500,
            background: 'var(--accent, oklch(0.55 0.15 250))', color: '#fff',
            border: 'none', borderRadius: 6, cursor: 'pointer',
            fontFamily: 'inherit',
          }}
        >{t.save}</button>
      </div>
    </div>
  );
}

Object.assign(window, { DetailModal });
