/** The four signature elements: matchbook, napkin, overprint (a CSS class) and the tab. */
import { napkinRotationClient } from "@/lib/rotation";

export function Matchbook({ lines, strip, width = 112, height = 176, rotate = -6, size = 30 }: { lines: string; strip?: string; width?: number; height?: number; rotate?: number; size?: number }) {
  return (
    <div className="matchbook" style={{ width, height, transform: `rotate(${rotate}deg)` }} aria-hidden>
      <span className="display" style={{ fontSize: size, lineHeight: `${Math.round(size * 0.9)}px`, padding: "14px 12px 0" }}>
        {lines}
      </span>
      <span className="matchbook-strip" style={{ minHeight: Math.round(height * 0.17), padding: strip ? "8px 12px" : 0 }}>
        {strip ? <span className="display" style={{ color: "var(--on-butter)", fontSize: Math.round(size * 0.6) }}>{strip}</span> : null}
      </span>
    </div>
  );
}

/** Homepage illustration: the matchbook and a pile of napkins with grey lines where the words would be. */
export function MatchbookPile() {
  return (
    <div aria-hidden style={{ display: "flex", alignItems: "center", justifyContent: "center", height: 220, position: "relative" }}>
      <div style={{ position: "relative", zIndex: 2 }}>
        <Matchbook lines="Got a story?" width={122} height={190} size={32} />
      </div>
      <div className="napkin" style={{ width: 122, height: 122, padding: 14, display: "flex", flexDirection: "column", gap: 9, transform: "rotate(5deg)", marginLeft: -14, zIndex: 1 }}>
        <span className="line" style={{ width: "100%" }} />
        <span className="line" style={{ width: "80%" }} />
        <span className="line" style={{ width: "92%" }} />
        <span className="line" style={{ width: "60%" }} />
      </div>
      <div className="napkin" style={{ width: 112, height: 112, padding: 14, display: "flex", flexDirection: "column", gap: 9, transform: "rotate(-3deg)", marginLeft: -24, marginTop: 70, background: "var(--butter)", zIndex: 3 }}>
        <span className="line" style={{ width: "100%", background: "color-mix(in srgb, var(--on-butter) 25%, transparent)" }} />
        <span className="line" style={{ width: "70%", background: "color-mix(in srgb, var(--on-butter) 25%, transparent)" }} />
        <span className="line" style={{ width: "88%", background: "color-mix(in srgb, var(--on-butter) 25%, transparent)" }} />
      </div>
    </div>
  );
}

export function Napkin({
  id,
  question,
  by,
  children,
  flat,
  className = "",
}: {
  id: string;
  question?: string;
  by?: string;
  children: React.ReactNode;
  flat?: boolean;
  className?: string;
}) {
  const rot = flat ? 0 : napkinRotationClient(id);
  return (
    <article className={`napkin ${className}`} style={rot ? { transform: `rotate(${rot}deg)` } : undefined}>
      {question ? <span className="napkin-q">{question}</span> : null}
      {children}
      {by ? <span className="label napkin-by">{by}</span> : null}
    </article>
  );
}

/** Tally marks in groups of five, cobalt, inline SVG. */
export function Tally({ count, color = "var(--cobalt)" }: { count: number; color?: string }) {
  const groups: number[] = [];
  let r = count;
  while (r > 0) {
    const k = Math.min(5, r);
    groups.push(k);
    r -= k;
  }
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }} aria-hidden>
      {groups.map((k, i) => {
        let d = "";
        for (let j = 0; j < Math.min(k, 4); j++) d += `M${4 + 6 * j} 2 V22 `;
        if (k === 5) d += "M1 18 L26 6";
        return (
          <svg key={i} width="28" height="24" viewBox="0 0 28 24">
            <path d={d} stroke={color} strokeWidth="2.5" strokeLinecap="round" fill="none" />
          </svg>
        );
      })}
    </div>
  );
}

export function TabCount({ count }: { count: number }) {
  return (
    <div className="box" style={{ padding: 12 }}>
      <span className="label">The tab</span>
      <span className="num" style={{ display: "block", fontSize: 48, color: "var(--cobalt)" }}>
        {count} {count === 1 ? "story" : "stories"}
      </span>
      <div style={{ marginTop: 10, minHeight: 24 }}>
        <Tally count={count} />
      </div>
    </div>
  );
}

export function Countdown({ days, dateLabel }: { days: number | null; dateLabel: string }) {
  return (
    <div className="box-cobalt">
      <span className="label">Until the wedding</span>
      {days === null ? (
        <span className="small" style={{ display: "block", marginTop: 4 }}>Add the date below and we&apos;ll count down.</span>
      ) : (
        <>
          <span className="num" style={{ display: "block", fontSize: 48, color: "var(--butter)" }}>
            {days < 0 ? "Done" : days === 0 ? "Today" : `${days} ${days === 1 ? "day" : "days"}`}
          </span>
          <span style={{ display: "block", fontSize: 15, marginTop: 8 }}>{dateLabel}</span>
        </>
      )}
    </div>
  );
}
