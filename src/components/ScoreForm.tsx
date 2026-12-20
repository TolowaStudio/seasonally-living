"use client";

import { useState, useSyncExternalStore } from "react";
import { SCORE_VALUES } from "@/lib/post-purchase";

type Status = "idle" | "sending" | "sent" | "error";

// false during server render and before hydration, true once the client has taken over.
const noopSubscribe = () => () => {};
const useHydrated = () => useSyncExternalStore(noopSubscribe, () => true, () => false);

/** 1-10 score (SL-74). After submit it shows the SAME review link for every score: never a filter. */
export default function ScoreForm({ initial, reference, reviewUrl, phoneDisplay }: { initial: number | null; reference: string; reviewUrl: string; phoneDisplay: string }) {
  const [score, setScore] = useState<number | null>(initial);
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");
  const hydrated = useHydrated();

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (score === null || status === "sending") return;
    const fd = new FormData(e.currentTarget);
    setStatus("sending");
    setError("");
    try {
      const res = await fetch("/api/score", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ score, ref: reference, comment: fd.get("comment"), email: fd.get("email"), sl_hp: fd.get("sl_hp") }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.error || "Something went wrong");
      setStatus("sent");
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : "Something went wrong");
    }
  }

  if (status === "sent") {
    return (
      <div className="form-status" role="status">
        <p className="h-md">Thank you. Cam will read this himself.</p>
        <p className="body-muted" style={{ marginTop: 8, maxWidth: "46ch" }}>
          If you have a minute, a public Google review also helps your neighbors find us. We ask everyone the same way, and we don&rsquo;t offer anything in return.
        </p>
        <a href={reviewUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-lg" style={{ marginTop: 16, display: "inline-flex" }}>
          Leave a Google review
        </a>
      </div>
    );
  }

  return (
    // method="post": if this ever submits natively (JS off, hydration late) the private fields go in a request body,
    // never into the URL. The Send button is also disabled until hydration, so the normal path is the fetch above.
    <form method="post" action="/api/score" onSubmit={onSubmit} style={{ display: "grid", gap: 16 }} aria-label="Rate us from 1 to 10">
      <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
        <legend className="h-md">How did we do? 1 is poor, 10 is great.</legend>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
          {SCORE_VALUES.map((n) => (
            <button key={n} type="button" className={n === score ? "btn btn-primary" : "btn btn-outline"} aria-pressed={n === score} onClick={() => setScore(n)} style={{ minWidth: 48, justifyContent: "center" }}>
              {n}
            </button>
          ))}
        </div>
      </fieldset>
      <div className="field">
        <label htmlFor="sc-comment">Anything you want Cam to know? (optional)</label>
        <textarea id="sc-comment" name="comment" className="textarea" maxLength={2000} />
      </div>
      <div className="field">
        <label htmlFor="sc-email">Email, if you&rsquo;d like a reply (optional)</label>
        <input id="sc-email" name="email" className="input" type="email" autoComplete="email" />
      </div>
      <input name="sl_hp" tabIndex={-1} autoComplete="off" aria-hidden style={{ position: "absolute", left: -9999 }} />
      {status === "error" && <p role="alert" style={{ color: "#d4573f" }}>{error}. You can also call {phoneDisplay}.</p>}
      <button className="btn btn-primary btn-lg" type="submit" disabled={!hydrated || score === null || status === "sending"} style={{ justifySelf: "start" }}>
        {status === "sending" ? "Sending..." : "Send my score"}
      </button>
    </form>
  );
}
