"use client";

import { useState } from "react";
import Icon from "./Icon";
import { PICKABLE_INTERESTS } from "@/lib/interests";
import { NOTE_CONSENT_TEXT } from "@/lib/note-consent";
import { getAttribution } from "@/lib/attribution";
import { leadMetaPayload, noteLeadConversionAfterSuccess } from "@/lib/lead-conversion-flow";
import { LEAD_HONEYPOT_FIELD } from "@/lib/lead-honeypot";
import { getMetaBrowserIds, newConversionEventId, trackConversion } from "@/lib/track";

// With `guide` set (a /guides/[slug] page) the topic is fixed by the guide and the person gets that guide after confirming.
export default function NoteForm({ compact = false, defaultInterest, guide, guideTitle, submitLabel, label = "Get the Seasonally Living note" }: { compact?: boolean; defaultInterest?: string; guide?: string; guideTitle?: string; submitLabel?: string; label?: string }) {
  const [picked, setPicked] = useState<string[]>(defaultInterest ? [defaultInterest] : []);
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [pending, setPending] = useState(true);
  const [confirmFailed, setConfirmFailed] = useState(false);
  const [error, setError] = useState("");

  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setStatus("sending");
    setError("");
    try {
      const eventId = newConversionEventId();
      const { fbp, fbc } = getMetaBrowserIds();
      const path = window.location.pathname + window.location.search;
      const res = await fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "note",
          interests: picked,
          guide,
          attribution: getAttribution(),
          name: fd.get("name"),
          email: fd.get("email"),
          optIn: true,
          source: path,
          [LEAD_HONEYPOT_FIELD]: fd.get(LEAD_HONEYPOT_FIELD),
          ...leadMetaPayload(eventId, fbp, fbc),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.error || "");
      setPending(data.pending !== false);
      setConfirmFailed(data.confirmFailed === true);
      setStatus("sent");
      const conversion = noteLeadConversionAfterSuccess({
        ok: true,
        success: true,
        eventId,
        guide,
        interests: picked,
        path: window.location.pathname,
      });
      if (conversion) trackConversion(conversion.name, conversion.props);
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : "");
    }
  }

  if (status === "sent") {
    return (
      <div className="form-status" role="status">
        <p className="h-md">{confirmFailed ? "Thanks, we have your address." : pending ? "Check your email." : "You\u2019re in."}</p>
        <p className="body-muted" style={{ marginTop: 8 }}>
          {confirmFailed
            ? "Our confirmation email didn\u2019t go out just now. We\u2019ve saved your signup and will follow up, and nothing arrives until you confirm."
            : pending
            ? `We sent a link to confirm your address${guideTitle ? `, and your guide is waiting behind it` : ""}. Nothing else arrives until you click it. Check spam if you don\u2019t see it.`
            : "Thanks for signing up. The first note goes out next month."}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} style={{ display: "grid", gap: 14 }} aria-label={label}>
      {!guide && <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {PICKABLE_INTERESTS.map((i) => (
          <button
            type="button"
            key={i.id}
            className={`chip${picked.includes(i.id) ? " active" : ""}`}
            aria-pressed={picked.includes(i.id)}
            onClick={() => toggle(i.id)}
            title={i.magnet}
          >
            {i.label}
          </button>
        ))}
      </div>}
      <div className="form-row2" style={{ display: "grid", gridTemplateColumns: compact ? "1fr" : "1fr 1fr", gap: 12 }}>
        {!compact && <input name="name" className="input" placeholder="First name" autoComplete="given-name" aria-label="First name" />}
        <input name="email" className="input" type="email" required placeholder="Email address" autoComplete="email" aria-label="Email address" />
      </div>
      <input name={LEAD_HONEYPOT_FIELD} tabIndex={-1} autoComplete="off" aria-hidden style={{ position: "absolute", left: -9999 }} />
      <button className="btn btn-primary" type="submit" disabled={status === "sending"} style={{ justifySelf: "start" }}>
        {status === "sending" ? "Sending..." : submitLabel ?? "Get the note"} <Icon name="arrow" size={16} />
      </button>
      {status === "error" && <p className="small" style={{ color: "#d4573f" }}>{error ? `${error} ` : "That didn\u2019t go through. "}Please try again or call (509) 667-8833.</p>}
      <p className="tiny" style={{ color: "var(--muted)" }}>{NOTE_CONSENT_TEXT} We never sell your email.</p>
    </form>
  );
}
