"use client";

import { useState } from "react";
import Icon from "./Icon";
import { fallbackCopy, type ChemResult } from "@/lib/chem-qa";

const EXAMPLES = ["What should I use bromine for?", "Chlorine vs. bromine?", "What does UV do?"];

type Props = { phoneDisplay: string; phoneTel: string; kb: { id: string; title: string; answer: string; points: string[]; source: string }[] };

export default function ChemicalQA({ phoneDisplay, phoneTel, kb }: Props) {
  const [q, setQ] = useState("");
  const [asked, setAsked] = useState("");
  const [result, setResult] = useState<ChemResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function ask(question: string) {
    const text = question.trim();
    if (!text) return;
    setBusy(true);
    setFailed(false);
    try {
      const res = await fetch("/api/spa-care/ask", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question: text }) });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error("ask failed");
      setAsked(text);
      setResult(data.result as ChemResult);
    } catch {
      setAsked(text);
      setResult(null);
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  const counter = (
    <p className="body-muted" style={{ marginTop: 16 }}>
      Not sure, or want it matched to your water? Call <a className="ul-link" href={`tel:${phoneTel}`}>{phoneDisplay}</a> or bring a water sample to the showroom counter in Wenatchee, and we&apos;ll sort it out with you.
    </p>
  );

  return (
    <section className="section-sm" id="ask" style={{ scrollMarginTop: "var(--nav-h)" }}>
      <div className="wrap">
        <div className="card" style={{ padding: 30, maxWidth: 820 }}>
          <span className="eyebrow">Water-care Q&amp;A</span>
          <h2 className="h-md" style={{ marginTop: 10 }}>Ask a water question.</h2>
          <p className="body-muted" style={{ marginTop: 8 }}>
            Answers come from the Seasonally Living water-care notes below, and each one shows its source. It is general guidance: your product label and your spa or pool manual come first.
          </p>
          <form onSubmit={(e) => { e.preventDefault(); void ask(q); }} style={{ marginTop: 18 }}>
            <div className="field">
              <label htmlFor="chem-q">Your question</label>
              <input id="chem-q" className="input" type="text" maxLength={300} value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. Chlorine vs. bromine?" autoComplete="off" />
            </div>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 14 }}>
              <button type="submit" className="btn btn-primary" disabled={busy || !q.trim()}>{busy ? "Looking…" : "Ask"} <Icon name="arrow" size={16} /></button>
              {EXAMPLES.map((ex) => (
                <button key={ex} type="button" className="btn btn-glass" disabled={busy} onClick={() => { setQ(ex); void ask(ex); }}>{ex}</button>
              ))}
            </div>
          </form>

          <div aria-live="polite" style={{ marginTop: 22 }}>
            {failed && <p className="body-muted">We couldn&apos;t look that up just now. Please call <a className="ul-link" href={`tel:${phoneTel}`}>{phoneDisplay}</a> or stop by the counter.</p>}
            {result?.status === "answer" && (
              <div>
                <p className="body-muted" style={{ fontSize: 13 }}>You asked: {asked}</p>
                {result.answers.map((a) => (
                  <div key={a.id} style={{ marginTop: 14 }}>
                    <p className="h-md" style={{ fontSize: 20 }}>{a.title}</p>
                    <p style={{ marginTop: 6 }}>{a.answer}</p>
                    {a.points.length > 0 && (
                      <ul className="list-check" style={{ marginTop: 10 }}>
                        {a.points.map((p) => <li key={p}><Icon name="check" size={16} /> {p}</li>)}
                      </ul>
                    )}
                    <p className="body-muted" style={{ fontSize: 13, marginTop: 8 }}>Source: <a className="ul-link" href={`#kb-${a.id}`}>{a.title}</a> · {a.source}</p>
                  </div>
                ))}
                {counter}
              </div>
            )}
            {result?.status === "fallback" && (
              <div>
                <p className="body-muted" style={{ fontSize: 13 }}>You asked: {asked}</p>
                <p style={{ marginTop: 10 }}>{fallbackCopy(result.reason).message}</p>
                {counter}
              </div>
            )}
          </div>
        </div>

        <div style={{ marginTop: 40 }}>
          <h3 className="h-md">Our water-care notes</h3>
          <div className="grid-3" style={{ marginTop: 20 }}>
            {kb.map((e) => (
              <article key={e.id} id={`kb-${e.id}`} className="season-card" style={{ scrollMarginTop: "var(--nav-h)" }}>
                <p className="h-md" style={{ fontSize: 20 }}>{e.title}</p>
                <p className="body-muted" style={{ marginTop: 8 }}>{e.answer}</p>
                {e.points.length > 0 && (
                  <ul className="list-check" style={{ marginTop: 10 }}>
                    {e.points.map((p) => <li key={p}><Icon name="check" size={16} /> {p}</li>)}
                  </ul>
                )}
                <p className="body-muted" style={{ fontSize: 13, marginTop: 8 }}>Source: {e.source}</p>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
