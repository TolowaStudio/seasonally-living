import Link from "next/link";
import Icon from "./Icon";

/** SL-78: hearth supplies venting section points to the dedicated teaching page. */
export default function HearthVentingLink() {
  return (
    <section className="section-sm bg-paper2" aria-labelledby="hearth-venting-link">
      <div className="wrap split" style={{ alignItems: "center" }}>
        <div>
          <span className="kicker">Venting</span>
          <h2 className="h-lg" id="hearth-venting-link" style={{ marginTop: 14 }}>
            It&apos;s not stovepipe — see the Class A stack.
          </h2>
          <p className="body-muted" style={{ marginTop: 12, maxWidth: 520 }}>
            Connector pipe vs listed chimney, part by part. The same guide our counter staff use when they design a run with you.
          </p>
        </div>
        <Link href="/venting" className="btn btn-primary btn-lg">
          Open the venting guide <Icon name="arrow" size={18} />
        </Link>
      </div>
    </section>
  );
}