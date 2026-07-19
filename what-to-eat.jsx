import React, { useState, useRef, useEffect } from "react";

const FONT_IMPORT = `@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;700&family=Space+Mono:wght@400;700&display=swap');`;

export default function WhatToEat() {
  const [items, setItems] = useState([]);
  const [draft, setDraft] = useState("");
  const [mode, setMode] = useState("quick");
  const [diet, setDiet] = useState("any");
  const [cuisine, setCuisine] = useState("any");
  const [loading, setLoading] = useState(false);
  const [log, setLog] = useState([]);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [favorites, setFavorites] = useState([]);
  const [history, setHistory] = useState([]);
  const [tab, setTab] = useState("suggest");
  const logEndRef = useRef(null);
  const [ticketNo, setTicketNo] = useState(104);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [log]);

  const addItem = () => {
    const v = draft.trim();
    if (!v) return;
    setItems((prev) => [...prev, v]);
    setDraft("");
  };
  const removeItem = (idx) => setItems((prev) => prev.filter((_, i) => i !== idx));

  const modeLabel = {
    quick: "no-cook · under 5 min",
    effort: "willing to cook",
    order: "ideas to order in",
  };
  const dietLabel = { any: "no restriction", veg: "vegetarian", egg: "eggetarian", nonveg: "non-vegetarian", vegan: "vegan" };
  const cuisineLabel = { any: "any cuisine", indian: "Indian", continental: "continental", asian: "asian", quick_snack: "street / snacky" };

  const pushLog = (line) => setLog((prev) => [...prev, line]);

  const dishIcon = (name = "") => {
    const n = name.toLowerCase();
    if (/rice|khichdi|biryani|pulao/.test(n)) return "🍚";
    if (/egg/.test(n)) return "🍳";
    if (/sandwich|toast|bread/.test(n)) return "🥪";
    if (/noodle|ramen|pasta/.test(n)) return "🍜";
    if (/curry|dal|sabzi|gravy/.test(n)) return "🍛";
    if (/soup/.test(n)) return "🥣";
    if (/salad/.test(n)) return "🥗";
    if (/roll|wrap|paratha|roti/.test(n)) return "🌯";
    if (/pizza/.test(n)) return "🍕";
    if (/tea|coffee|shake|smoothie/.test(n)) return "🥤";
    if (/momo|dumpling/.test(n)) return "🥟";
    return "🍽️";
  };

  const toggleFavorite = (opt) => {
    setFavorites((prev) => {
      const exists = prev.find((f) => f.name === opt.name);
      if (exists) return prev.filter((f) => f.name !== opt.name);
      return [...prev, opt];
    });
  };
  const isFavorite = (opt) => favorites.some((f) => f.name === opt.name);

  const run = async () => {
    setError(null);
    setResult(null);
    setLoading(true);
    setLog([]);
    setTab("suggest");
    setTicketNo((n) => n + 1);

    const steps = [
      "reading order pad...",
      `mode: ${modeLabel[mode]}`,
      `diet: ${dietLabel[diet]}  ·  cuisine: ${cuisineLabel[cuisine]}`,
      items.length ? `on hand: ${items.join(", ")}` : "on hand: nothing listed, assuming basic staples",
      "firing suggestions...",
    ];
    for (let i = 0; i < steps.length; i++) {
      await new Promise((r) => setTimeout(r, 170));
      pushLog(steps[i]);
    }

    const systemPrompt = `You suggest what to eat. Return ONLY valid JSON, no markdown fences, no preamble.
Schema:
{ "options": [ { "name": string, "why": string (max 12 words), "time": string, "steps": [string,string,string] (max 3, terse, imperative) } ] }
Give exactly 3 options. Keep terse, this renders on a small ticket UI. Respect dietary restriction strictly.`;
    const userPrompt = `Mode: ${mode} (${modeLabel[mode]}).
Diet: ${diet} (${dietLabel[diet]}).
Cuisine preference: ${cuisine} (${cuisineLabel[cuisine]}).
Available ingredients: ${items.length ? items.join(", ") : "none specified, assume basic Indian pantry staples (rice, dal, atta, onion, tomato, spices)"}.
Suggest 3 food options fitting all constraints. If mode is "order", steps should be 3 short tips on what to order/look for instead of cooking steps.`;

    try {
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-6",
          max_tokens: 1000,
          system: systemPrompt,
          messages: [{ role: "user", content: userPrompt }],
        }),
      });
      const data = await response.json();
      const text = data?.content?.find((b) => b.type === "text")?.text || "";
      const clean = text.replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(clean);
      pushLog("ticket ready.");
      await new Promise((r) => setTimeout(r, 150));
      setResult(parsed);
      setHistory((prev) => [
        { time: new Date().toLocaleString(), mode, diet, cuisine, items: [...items], options: parsed.options },
        ...prev,
      ].slice(0, 20));
    } catch (e) {
      pushLog(`error: ${e.message || "something went wrong"}`);
      setError("Couldn't fetch suggestions. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const surpriseMe = () => {
    const modes = Object.keys(modeLabel);
    const diets = Object.keys(dietLabel);
    const cuisines = Object.keys(cuisineLabel);
    setMode(modes[Math.floor(Math.random() * modes.length)]);
    setDiet(diets[Math.floor(Math.random() * diets.length)]);
    setCuisine(cuisines[Math.floor(Math.random() * cuisines.length)]);
    setTimeout(run, 60);
  };

  return (
    <div style={styles.page}>
      <style>{FONT_IMPORT}{`
        ::-webkit-scrollbar { width: 8px; height: 8px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #2c3634; border-radius: 4px; }
        .wte-input::placeholder { color: #5c6a67; }
        .wte-btn-hover:hover { border-color: #5fd1d9 !important; color: #5fd1d9 !important; }
        @keyframes wteTicketIn {
          from { opacity: 0; transform: translateY(14px) rotate(-0.5deg); }
          to { opacity: 1; transform: translateY(0) rotate(0deg); }
        }
        .wte-ticket-in { animation: wteTicketIn 0.45s cubic-bezier(0.16,1,0.3,1); }
        .wte-card { transition: transform 0.15s ease, box-shadow 0.15s ease; }
        .wte-card:hover { transform: translateY(-2px); box-shadow: 0 8px 18px -10px rgba(0,0,0,0.35); }
        @media (min-width: 860px) {
          .wte-grid { grid-template-columns: 320px 1fr !important; align-items: start; }
        }
      `}</style>
      <div style={styles.noise} />
      <div style={styles.container}>
        <Header tab={tab} setTab={setTab} favCount={favorites.length} histCount={history.length} />

        {tab === "suggest" && (
          <div style={styles.grid} className="wte-grid">
            <OrderPad
              items={items} draft={draft} setDraft={setDraft} addItem={addItem} removeItem={removeItem}
              mode={mode} setMode={setMode} diet={diet} setDiet={setDiet} cuisine={cuisine} setCuisine={setCuisine}
              modeLabel={modeLabel} dietLabel={dietLabel} cuisineLabel={cuisineLabel}
              run={run} loading={loading} surpriseMe={surpriseMe}
            />
            <div style={styles.rail}>
              <div style={styles.railLabel}>
                <span style={styles.railLabelText}>KITCHEN RAIL</span>
                <span style={styles.railLabelLine} />
              </div>
              <div style={styles.terminal}>
                {log.length === 0 && !result && (
                  <div style={styles.idleState}>
                    <div style={styles.idleIcon}>◌</div>
                    <div style={styles.idleText}>No ticket yet. Fill the pad and send an order.</div>
                  </div>
                )}
                {log.map((line, i) => (
                  <div key={i} style={styles.logLine}><span style={styles.logDot}>·</span>{line}</div>
                ))}
                {error && <div style={styles.errorLine}>{error}</div>}
                {result && (
                  <Ticket
                    ticketNo={ticketNo}
                    options={result.options}
                    mode={mode} diet={diet} cuisine={cuisine}
                    modeLabel={modeLabel} dietLabel={dietLabel} cuisineLabel={cuisineLabel}
                    isFavorite={isFavorite} toggleFavorite={toggleFavorite} dishIcon={dishIcon}
                  />
                )}
                <div ref={logEndRef} />
              </div>
            </div>
          </div>
        )}

        {tab === "favorites" && (
          <div style={styles.rail}>
            <div style={styles.railLabel}>
              <span style={styles.railLabelText}>SAVED</span>
              <span style={styles.railLabelLine} />
            </div>
            {favorites.length === 0 ? (
              <div style={styles.idleState}>
                <div style={styles.idleIcon}>☆</div>
                <div style={styles.idleText}>Nothing saved yet. Star a dish to pin it here.</div>
              </div>
            ) : (
              <div style={styles.favGrid}>
                {favorites.map((opt, i) => (
                  <FoodCard key={i} opt={opt} isFav={true} onToggleFav={() => toggleFavorite(opt)} icon={dishIcon(opt.name)} />
                ))}
              </div>
            )}
          </div>
        )}

        {tab === "history" && (
          <div style={styles.rail}>
            <div style={styles.railLabel}>
              <span style={styles.railLabelText}>PAST ORDERS</span>
              <span style={styles.railLabelLine} />
            </div>
            {history.length === 0 ? (
              <div style={styles.idleState}>
                <div style={styles.idleIcon}>⌛</div>
                <div style={styles.idleText}>No past orders yet.</div>
              </div>
            ) : (
              <div style={styles.historyList}>
                {history.map((h, i) => (
                  <div key={i} style={styles.historyItem}>
                    <div style={styles.historyMeta}>
                      <span>{h.time}</span>
                      <span style={styles.historyTag}>{h.mode} · {h.diet} · {h.cuisine}</span>
                    </div>
                    <div style={styles.historyOptions}>{h.options.map((o) => o.name).join("  ·  ")}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function Header({ tab, setTab, favCount, histCount }) {
  const tabs = [
    { key: "suggest", label: "Order" },
    { key: "favorites", label: `Saved${favCount ? ` · ${favCount}` : ""}` },
    { key: "history", label: `Log${histCount ? ` · ${histCount}` : ""}` },
  ];
  return (
    <div style={styles.header}>
      <div style={styles.headerTop}>
        <div>
          <div style={styles.brand}>
            <span style={styles.brandMark}>◆</span> WHAT TO EAT
          </div>
          <div style={styles.brandSub}>a small kitchen decision terminal</div>
        </div>
        <div style={styles.headerClock}>{new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</div>
      </div>
      <div style={styles.tabRow}>
        {tabs.map((t) => (
          <button key={t.key} onClick={() => setTab(t.key)}
            style={{ ...styles.tabBtn, ...(tab === t.key ? styles.tabBtnActive : {}) }}>
            {t.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function OrderPad({ items, draft, setDraft, addItem, removeItem, mode, setMode, diet, setDiet, cuisine, setCuisine, modeLabel, dietLabel, cuisineLabel, run, loading, surpriseMe }) {
  return (
    <div style={styles.pad}>
      <div style={styles.padClip} />
      <div style={styles.padInner}>
        <SectionLabel n="01" text="On hand" />
        <div style={styles.inputRow}>
          <input
            className="wte-input"
            style={styles.input}
            value={draft}
            placeholder="add an ingredient, enter to add"
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addItem()}
          />
          <button className="wte-btn-hover" style={styles.addBtn} onClick={addItem}>+</button>
        </div>
        <div style={styles.chips}>
          {items.length === 0 && <span style={styles.emptyHint}>nothing listed — staples assumed</span>}
          {items.map((it, idx) => (
            <span key={idx} style={styles.chip} onClick={() => removeItem(idx)}>{it}<span style={styles.chipX}>×</span></span>
          ))}
        </div>

        <SectionLabel n="02" text="Mode" style={{ marginTop: 22 }} />
        <SelectRow options={modeLabel} value={mode} onChange={setMode} />

        <SectionLabel n="03" text="Diet" style={{ marginTop: 18 }} />
        <SelectRow options={dietLabel} value={diet} onChange={setDiet} />

        <SectionLabel n="04" text="Cuisine" style={{ marginTop: 18 }} />
        <SelectRow options={cuisineLabel} value={cuisine} onChange={setCuisine} />

        <button style={{ ...styles.runBtn, ...(loading ? styles.runBtnDisabled : {}) }} onClick={run} disabled={loading}>
          {loading ? "SENDING TO KITCHEN…" : "SEND ORDER →"}
        </button>
        <button style={styles.surpriseBtn} onClick={surpriseMe} disabled={loading}>
          🎲 surprise me
        </button>
      </div>
    </div>
  );
}

function SectionLabel({ n, text, style }) {
  return (
    <div style={{ ...styles.sectionLabel, ...style }}>
      <span style={styles.sectionLabelN}>{n}</span>{text}
    </div>
  );
}

function SelectRow({ options, value, onChange }) {
  return (
    <div style={styles.selectRow}>
      {Object.entries(options).map(([key, label]) => (
        <button key={key} onClick={() => onChange(key)}
          style={{ ...styles.selectBtn, ...(value === key ? styles.selectBtnActive : {}) }}>
          {label}
        </button>
      ))}
    </div>
  );
}

function Ticket({ ticketNo, options, mode, diet, cuisine, modeLabel, dietLabel, cuisineLabel, isFavorite, toggleFavorite, dishIcon }) {
  return (
    <div style={styles.ticket} className="wte-ticket-in">
      <div style={styles.ticketTear} />
      <div style={styles.ticketHead}>
        <span style={styles.ticketNo}>#{ticketNo}</span>
        <span style={styles.ticketStamp}>SUGGESTED</span>
      </div>
      <div style={styles.ticketMeta}>
        {modeLabel[mode]} · {dietLabel[diet]} · {cuisineLabel[cuisine]}
      </div>
      <div style={styles.ticketDivider} />
      <div style={styles.ticketBody}>
        {options.map((opt, i) => (
          <FoodCard key={i} opt={opt} isFav={isFavorite(opt)} onToggleFav={() => toggleFavorite(opt)} idx={i} icon={dishIcon ? dishIcon(opt.name) : "🍽️"} />
        ))}
      </div>
      <div style={styles.ticketTear} />
    </div>
  );
}

function FoodCard({ opt, isFav, onToggleFav, idx, icon }) {
  return (
    <div style={styles.card} className="wte-card">
      <div style={styles.cardHead}>
        <span style={styles.cardIcon}>{icon || "🍽️"}</span>
        {typeof idx === "number" && <span style={styles.cardIdx}>0{idx + 1}</span>}
        <span style={styles.cardName}>{opt.name}</span>
        <span style={styles.cardTime}>{opt.time}</span>
        <button style={styles.favBtn} onClick={onToggleFav} title="save">{isFav ? "★" : "☆"}</button>
      </div>
      <div style={styles.cardWhy}>{opt.why}</div>
      <ul style={styles.cardSteps}>
        {opt.steps.map((s, si) => <li key={si} style={styles.cardStep}>{s}</li>)}
      </ul>
    </div>
  );
}

// ---- palette ----
const BG = "#0b0f0e";
const PAD_BG = "linear-gradient(180deg, #171f1d 0%, #131a18 100%)";
const TICKET_BG = "#f4efe1";
const TICKET_INK = "#1c211f";
const BORDER = "#263230";
const INK = "#e9e4d6";
const MUTED = "#7c8b87";
const CYAN = "#5fd1d9";
const CYAN_SOFT = "#5fd1d91a";
const AMBER = "#e3a13f";
const RED = "#d9553f";

const displayFont = "'Space Grotesk', ui-sans-serif, sans-serif";
const monoFont = "'Space Mono', ui-monospace, monospace";

const styles = {
  page: { minHeight: "100vh", background: BG, color: INK, fontFamily: monoFont, padding: "30px 16px 60px", position: "relative" },
  noise: { position: "fixed", inset: 0, pointerEvents: "none", background: "radial-gradient(ellipse at top, rgba(95,209,217,0.05), transparent 60%)" },
  container: { maxWidth: 960, margin: "0 auto", position: "relative" },

  header: { marginBottom: 22 },
  headerTop: { display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 16 },
  brand: { fontFamily: displayFont, fontWeight: 700, fontSize: 22, letterSpacing: 0.5, display: "flex", alignItems: "center", gap: 8, color: INK },
  brandMark: { color: CYAN, fontSize: 14 },
  brandSub: { fontSize: 12, color: MUTED, marginTop: 4, letterSpacing: 0.3 },
  headerClock: { fontSize: 12, color: MUTED, fontVariantNumeric: "tabular-nums" },
  tabRow: { display: "flex", gap: 4, borderBottom: `1px solid ${BORDER}`, paddingBottom: 0 },
  tabBtn: { background: "transparent", border: "none", borderBottom: "2px solid transparent", color: MUTED, fontFamily: monoFont, fontSize: 12.5, padding: "8px 14px", cursor: "pointer", letterSpacing: 0.3 },
  tabBtnActive: { color: CYAN, borderBottom: `2px solid ${CYAN}` },

  grid: { display: "grid", gridTemplateColumns: "1fr", gap: 18 },

  // order pad (clipboard styled)
  pad: { position: "relative", background: PAD_BG, border: `1px solid ${BORDER}`, borderRadius: 10, boxShadow: "0 20px 40px -20px rgba(0,0,0,0.6)" },
  padClip: { position: "absolute", top: -10, left: "50%", transform: "translateX(-50%)", width: 70, height: 20, background: "#0e1413", border: `1px solid ${BORDER}`, borderRadius: 6 },
  padInner: { padding: "26px 20px 22px" },

  sectionLabel: { fontFamily: displayFont, fontSize: 12, fontWeight: 700, letterSpacing: 1, color: INK, marginBottom: 10, display: "flex", alignItems: "center", gap: 8 },
  sectionLabelN: { color: AMBER, fontFamily: monoFont, fontSize: 11 },

  inputRow: { display: "flex", gap: 8 },
  input: { flex: 1, background: "#0e1413", border: `1px solid ${BORDER}`, borderRadius: 6, padding: "10px 12px", color: INK, fontFamily: monoFont, fontSize: 13, outline: "none" },
  addBtn: { background: "transparent", border: `1px solid ${BORDER}`, color: MUTED, borderRadius: 6, width: 40, fontFamily: monoFont, fontSize: 16, cursor: "pointer", transition: "all 0.15s" },

  chips: { display: "flex", flexWrap: "wrap", gap: 6, marginTop: 10, minHeight: 22 },
  emptyHint: { color: MUTED, fontSize: 11.5, fontStyle: "italic" },
  chip: { fontSize: 11.5, border: `1px solid ${CYAN}55`, color: CYAN, padding: "4px 9px", borderRadius: 12, cursor: "pointer" },
  chipX: { color: RED, marginLeft: 5 },

  selectRow: { display: "flex", gap: 6, flexWrap: "wrap" },
  selectBtn: { background: "transparent", border: `1px solid ${BORDER}`, color: MUTED, fontFamily: monoFont, fontSize: 11.5, padding: "7px 11px", borderRadius: 6, cursor: "pointer", transition: "all 0.15s" },
  selectBtnActive: { borderColor: AMBER, color: AMBER, background: "#e3a13f14" },

  runBtn: { marginTop: 24, width: "100%", background: CYAN, color: "#08191b", border: "none", borderRadius: 7, padding: "13px 0", fontFamily: displayFont, fontWeight: 700, fontSize: 13, letterSpacing: 0.6, cursor: "pointer" },
  runBtnDisabled: { background: BORDER, color: MUTED, cursor: "not-allowed" },
  surpriseBtn: { marginTop: 10, width: "100%", background: "transparent", color: MUTED, border: `1px dashed ${BORDER}`, borderRadius: 7, padding: "10px 0", fontFamily: monoFont, fontSize: 12, letterSpacing: 0.3, cursor: "pointer" },

  // rail / results
  rail: {},
  railLabel: { display: "flex", alignItems: "center", gap: 10, marginBottom: 10 },
  railLabelText: { fontFamily: displayFont, fontSize: 11, fontWeight: 700, letterSpacing: 1.5, color: MUTED },
  railLabelLine: { flex: 1, height: 1, background: BORDER },

  terminal: { minHeight: 220 },
  idleState: { border: `1px dashed ${BORDER}`, borderRadius: 10, padding: "36px 20px", textAlign: "center" },
  idleIcon: { fontSize: 20, color: MUTED, marginBottom: 8 },
  idleText: { color: MUTED, fontSize: 12.5 },

  logLine: { color: MUTED, fontSize: 12.5, lineHeight: 1.9 },
  logDot: { color: CYAN, marginRight: 8 },
  errorLine: { color: RED, marginTop: 8, fontSize: 12.5 },

  // ticket
  ticket: { background: TICKET_BG, color: TICKET_INK, borderRadius: 4, padding: "18px 20px 10px", boxShadow: "0 24px 50px -20px rgba(0,0,0,0.7)", position: "relative" },
  ticketTear: { height: 8, background: `repeating-linear-gradient(90deg, ${BG} 0, ${BG} 6px, transparent 6px, transparent 12px)`, margin: "10px -20px 0" },
  ticketHead: { display: "flex", justifyContent: "space-between", alignItems: "center" },
  ticketNo: { fontFamily: displayFont, fontWeight: 700, fontSize: 14 },
  ticketStamp: { fontFamily: monoFont, fontSize: 10.5, letterSpacing: 1.5, color: "#8a6a2f", border: "1.5px solid #8a6a2f", padding: "2px 8px", borderRadius: 3, transform: "rotate(-3deg)" },
  ticketMeta: { fontSize: 11, color: "#5b6360", marginTop: 6 },
  ticketDivider: { borderTop: "1px dashed #c9c2ab", margin: "12px 0" },
  ticketBody: { display: "flex", flexDirection: "column", gap: 10 },

  favGrid: { display: "flex", flexDirection: "column", gap: 10 },

  card: { border: "1px solid #d8d1bb", borderRadius: 5, padding: "11px 13px", background: "#faf7ec" },
  cardHead: { display: "flex", alignItems: "center", gap: 8 },
  cardIcon: { fontSize: 15 },
  cardIdx: { fontSize: 10.5, color: "#a08a4a", fontFamily: monoFont },
  cardName: { fontFamily: displayFont, fontWeight: 700, fontSize: 13.5, flex: 1, color: TICKET_INK },
  cardTime: { fontSize: 10.5, color: "#7a7568" },
  favBtn: { background: "transparent", border: "none", color: "#c9862f", fontSize: 16, cursor: "pointer", padding: 0, lineHeight: 1 },
  cardWhy: { color: "#5b5749", fontSize: 11.5, marginTop: 4 },
  cardSteps: { margin: "8px 0 0", paddingLeft: 16, color: "#2a2a24", fontSize: 12 },
  cardStep: { marginBottom: 3 },

  historyList: { display: "flex", flexDirection: "column", gap: 10 },
  historyItem: { borderBottom: `1px solid ${BORDER}`, paddingBottom: 10 },
  historyMeta: { display: "flex", justifyContent: "space-between", fontSize: 11, color: MUTED, marginBottom: 4 },
  historyTag: { color: CYAN },
  historyOptions: { fontSize: 12.5, color: INK },
};
