/** SL-146: the owner's trade-in screening rules (Studio → Site settings). Renders nothing until there is at least one. */
export default function TradeInRules({ rules }: { rules?: (string | null)[] | null }) {
  const lines = (rules ?? []).filter((r): r is string => typeof r === "string" && r.trim() !== "");
  if (!lines.length) return null;
  return (
    <div data-trade-in-rules style={{ margin: "22px 0", maxWidth: "46ch" }}>
      <h3 className="h-md" style={{ fontSize: 22 }}>Before we take a trade-in</h3>
      <ul className="body-muted" style={{ marginTop: 10, paddingLeft: 20, listStyle: "disc" }}>
        {lines.map((r, i) => (
          <li key={i} style={{ marginTop: 6 }}>{r}</li>
        ))}
      </ul>
    </div>
  );
}
