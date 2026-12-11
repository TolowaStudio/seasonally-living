import Link from "next/link";
import Icon from "./Icon";

/** Points hearth-supplies visitors at the SL-78 teaching page instead of duplicating Class A copy here. */
export default function HearthSuppliesVentingPromo() {
  return (
    <section className="section-sm bg-bone" aria-labelledby="hearth-venting-h">
      <div className="wrap">
        <span className="kicker">Venting education</span>
        <h2 id="hearth-venting-h" className="h-lg" style={{ marginTop: 14, maxWidth: "24ch" }}>
          It&rsquo;s not stovepipe — see the full Class A stack.
        </h2>
        <p className="body-muted" style={{ marginTop: 12, maxWidth: "52ch" }}>
          We stock the parts on the shelf and teach how a listed chimney system goes together. For connector pipe vs Class A, the twelve core parts, and what wrong looks like, start on our venting page — then come up to the counter with your appliance label.
        </p>
        <Link href="/venting" className="btn btn-primary" style={{ marginTop: 22 }}>
          Read: It&rsquo;s not stovepipe <Icon name="arrow" size={16} className="arrow" />
        </Link>
      </div>
    </section>
  );
}