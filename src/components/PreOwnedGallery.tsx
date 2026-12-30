import Link from "next/link";
import PreOwnedAlertForm from "./PreOwnedAlertForm";
import PreOwnedBrowser from "./PreOwnedBrowser";
import PreOwnedSellForm from "./PreOwnedSellForm";
import PreOwnedSold from "./PreOwnedSold";
import TradeInRules from "./TradeInRules";
import { PRE_OWNED_FLOOR_INTRO, PRE_OWNED_FLOOR_INTRO_PHONE } from "@/lib/pre-owned-floor-intro";
import { getPreOwnedSpas, getSettings } from "@/lib/sanity";

/**
 * The /pre-owned floor: filterable gallery, recently found homes, arrival alerts and the sell/trade-in prompt.
 * Empty floor (TS-4998): never a blank grid. It shows how often tubs come in, the arrival alert and the
 * sell/trade-in form side by side, so an empty week still captures both buyers and supply.
 */
export default async function PreOwnedGallery() {
  const [spas, settings] = await Promise.all([getPreOwnedSpas(), getSettings()]);
  return (
    <>
      <section className="section-sm" id="floor" style={{ scrollMarginTop: "var(--nav-h)" }}>
        <div className="wrap">
          <span className="kicker">On the floor</span>
          <h2 className="h-xl" style={{ marginTop: 18 }}>What&apos;s here right now.</h2>
          <p className="body-muted" style={{ marginTop: 12, maxWidth: "56ch" }}>
            {PRE_OWNED_FLOOR_INTRO.split(PRE_OWNED_FLOOR_INTRO_PHONE)[0]}
            <a href={`tel:${settings.phoneTel}`} style={{ color: "var(--clay)", fontWeight: 600 }}>{settings.phoneDisplay}</a>
            {PRE_OWNED_FLOOR_INTRO.split(PRE_OWNED_FLOOR_INTRO_PHONE)[1]}
          </p>
          {spas.length === 0 ? (
            <div className="po-empty" style={{ marginTop: 28 }}>
              <p className="lead" style={{ maxWidth: "60ch" }}>
                Nothing on the floor this week. {settings.preOwnedArrivals}
              </p>
              <div className="grid-2" style={{ marginTop: 28, alignItems: "start", gap: "clamp(20px, 3vw, 32px)" }}>
                <div className="card" id="alert" style={{ padding: "clamp(24px, 4vw, 36px)", scrollMarginTop: "var(--nav-h)" }}>
                  <span className="kicker">Buying</span>
                  <h3 className="h-md" style={{ marginTop: 12 }}>Hear about the next one first.</h3>
                  <p className="body-muted" style={{ marginTop: 8, marginBottom: 20 }}>Tell us the size you want. We&apos;ll email you when a tub like it is on the floor, with its price.</p>
                  <PreOwnedAlertForm />
                </div>
                <div className="card" id="sell" style={{ padding: "clamp(24px, 4vw, 36px)", scrollMarginTop: "var(--nav-h)" }}>
                  <span className="kicker">Selling</span>
                  <h3 className="h-md" style={{ marginTop: 12 }}>Have a tub you&apos;re done with?</h3>
                  <p className="body-muted" style={{ marginTop: 8, marginBottom: 20 }}>Sell it or trade it toward another spa. We give you a straight number and haul the old one away.</p>
                  <TradeInRules rules={settings.tradeInRules} />
                  <PreOwnedSellForm />
                </div>
              </div>
            </div>
          ) : (
            <div style={{ marginTop: 28 }}>
              <PreOwnedBrowser spas={spas} />
            </div>
          )}
        </div>
      </section>

      <PreOwnedSold />

      {spas.length > 0 && <section className="section-sm bg-bone" id="alert" style={{ scrollMarginTop: "var(--nav-h)" }}>
        <div className="wrap split" style={{ alignItems: "start" }}>
          <div>
            <span className="kicker">Don&apos;t see the right one?</span>
            <h2 className="h-lg" style={{ marginTop: 16 }}>Tell us what you&apos;re after.</h2>
            <p className="body-muted" style={{ marginTop: 12, maxWidth: "46ch" }}>
              Tubs come through the shop all the time and the good ones go quickly. Tell us the size you want and we&apos;ll reach out when one like it arrives.
            </p>
            <p className="body-muted" style={{ marginTop: 22, maxWidth: "46ch" }}>
              Got an old tub of your own?{" "}
              <Link href="/pre-owned/sell" style={{ color: "var(--clay)", fontWeight: 600 }}>Sell or trade it in</Link>.
              Shopping for a used tub? Read the{" "}
              <Link href="/pre-owned/inspection-checklist" style={{ color: "var(--clay)", fontWeight: 600 }}>inspection checklist</Link>.
            </p>
            <TradeInRules rules={settings.tradeInRules} />
          </div>
          <div className="card" style={{ padding: "clamp(24px, 4vw, 40px)" }}>
            <PreOwnedAlertForm />
          </div>
        </div>
      </section>}
    </>
  );
}
