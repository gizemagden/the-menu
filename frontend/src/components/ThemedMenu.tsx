import { useEffect, useMemo, type CSSProperties, type ReactNode } from "react";
import { formatPrice } from "../price";
import { loadFont, resolveTheme, type Resolved, type ThemeConfig } from "../themes";
import type { MenuItem } from "../types";

export type Device = "mobile" | "tablet" | "desktop";

/** Shown when the owner has no items yet, so every theme still has content. */
export const SAMPLE_ITEMS: MenuItem[] = [
  { _id: "s1", name: "House special", description: "Our signature, made fresh every day.", type: "Favourites", price: "12.50" },
  { _id: "s2", name: "Seasonal pick", description: "Changes with what is best right now.", type: "Favourites", price: "9.00" },
  { _id: "s3", name: "Classic", description: "Simple, well made and always popular.", type: "Basics", price: "7.50" },
  { _id: "s4", name: "Little extra", description: "A small addition to finish things off.", type: "Basics", price: "3.00" },
];

function background(r: Resolved): CSSProperties {
  const { pal, def } = r;
  const line = pal.divider;
  if (r.bg === "gradient") {
    return { background: `linear-gradient(160deg, ${pal.bg}, ${r.soft})` };
  }
  if (r.bg === "texture" && def.texture !== "none") {
    const patterns: Record<string, string> = {
      paper: `radial-gradient(${line}55 1px, transparent 1px)`,
      lines: `repeating-linear-gradient(45deg, ${line}66 0 1px, transparent 1px 10px)`,
      dots: `radial-gradient(${r.accent}33 2px, transparent 2px)`,
      grid: `linear-gradient(${line} 1px, transparent 1px), linear-gradient(90deg, ${line} 1px, transparent 1px)`,
      leaf: `radial-gradient(${r.accent}22 3px, transparent 3px)`,
    };
    const size = def.texture === "grid" ? "24px 24px" : "14px 14px";
    return {
      backgroundColor: pal.bg,
      backgroundImage: patterns[def.texture],
      backgroundSize: size,
    };
  }
  return { background: pal.bg };
}

function CategoryHeading({ r, children }: { r: Resolved; children: ReactNode }) {
  const base: CSSProperties = {
    fontFamily: r.font.head,
    fontWeight: r.font.weight,
    margin: 0,
  };
  switch (r.def.cat) {
    case "centered":
      return <h3 style={{ ...base, textAlign: "center", fontStyle: "italic", color: r.text, fontSize: 22 }}>{children}</h3>;
    case "block":
      return <h3 style={{ ...base, background: r.fill, color: r.onFill, padding: "6px 12px", fontSize: 18, textTransform: "uppercase", display: "inline-block" }}>{children}</h3>;
    case "big":
      return <h3 style={{ ...base, fontSize: 34, color: r.pal.text, lineHeight: 1.05, borderBottom: `2px solid ${r.pal.divider}`, paddingBottom: 6 }}>{children}</h3>;
    case "capsrule":
      return <h3 style={{ ...base, fontSize: 14, letterSpacing: "0.2em", textTransform: "uppercase", color: r.text, borderBottom: `1px solid ${r.pal.divider}`, paddingBottom: 8 }}>{children}</h3>;
    case "sticker":
      return <h3 style={{ ...base, fontSize: 20, background: r.soft, color: r.softText, padding: "4px 14px", borderRadius: 999, display: "inline-block", transform: "rotate(-2deg)" }}>{children}</h3>;
    case "label":
      return <h3 style={{ ...base, fontSize: 12, letterSpacing: "0.08em", textTransform: "uppercase", color: r.text, background: r.soft, padding: "3px 8px", borderRadius: r.radius.chip, display: "inline-block" }}>{children}</h3>;
    case "leaf":
      return <h3 style={{ ...base, fontSize: 22, textAlign: "center", color: r.text }}>❦ {children}</h3>;
    default:
      return <h3 style={{ ...base, fontSize: 12, letterSpacing: "0.14em", textTransform: "uppercase", color: r.pal.muted }}>{children}</h3>;
  }
}

function Price({ r, value }: { r: Resolved; value: string }) {
  const style: CSSProperties = { fontWeight: 700, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" };
  switch (r.def.price) {
    case "fill":
      return <span style={{ ...style, background: r.fill, color: r.onFill, padding: "2px 8px", borderRadius: r.radius.chip }}>{formatPrice(value)}</span>;
    case "soft":
      return <span style={{ ...style, background: r.soft, color: r.softText, padding: "2px 10px", borderRadius: r.radius.chip }}>{formatPrice(value)}</span>;
    case "muted":
      return <span style={{ ...style, color: r.pal.muted, fontWeight: 500 }}>{formatPrice(value)}</span>;
    default:
      return <span style={{ ...style, color: r.price }}>{formatPrice(value)}</span>;
  }
}

/**
 * The public menu rendered with a theme. Used by the preview, gallery, studio,
 * print sheets and onboarding. All colours come from `resolveTheme`, so any
 * accent stays readable.
 */
export function ThemedMenu({
  items,
  config,
  businessName,
  device = "mobile",
  compact = false,
}: {
  items: MenuItem[];
  config: ThemeConfig;
  businessName: string;
  device?: Device;
  /** Smaller type and spacing for thumbnails. */
  compact?: boolean;
}) {
  const r = useMemo(() => resolveTheme(config), [config]);
  useEffect(() => loadFont(r.fontKey), [r.fontKey]);

  const groups = useMemo(() => {
    const map = new Map<string, MenuItem[]>();
    for (const item of items.length ? items : SAMPLE_ITEMS) {
      map.set(item.type, [...(map.get(item.type) ?? []), item]);
    }
    return [...map];
  }, [items]);

  const columns =
    r.def.layout === "list" ? 1 : device === "mobile" ? 1 : device === "tablet" ? 2 : 3;
  const border =
    r.def.border === "thick"
      ? `3px solid ${r.pal.divider}`
      : r.def.border === "thin"
        ? `1px solid ${r.pal.divider}`
        : "none";
  const name = businessName || "Our menu";

  return (
    <article
      style={{
        ...background(r),
        color: r.pal.text,
        fontFamily: r.font.body,
        fontSize: compact ? 11 : 15,
        lineHeight: 1.45,
        padding: compact ? 14 : device === "mobile" ? 20 : 36,
        display: "flex",
        flexDirection: "column",
        gap: compact ? 12 : 24,
        minHeight: "100%",
      }}
    >
      <header
        style={{
          textAlign: r.def.header === "left" ? "left" : "center",
          ...(r.def.header === "block"
            ? { background: r.fill, color: r.onFill, padding: 16, border }
            : {}),
        }}
      >
        <h2
          style={{
            margin: 0,
            fontFamily: r.font.head,
            fontWeight: r.font.weight,
            fontSize: compact ? 22 : 32,
            lineHeight: 1.1,
            color: r.def.header === "block" ? r.onFill : r.pal.text,
          }}
        >
          {name}
        </h2>
      </header>

      {groups.map(([category, list]) => (
        <section key={category} style={{ display: "flex", flexDirection: "column", gap: compact ? 8 : 14 }}>
          <CategoryHeading r={r}>{category}</CategoryHeading>
          <ul
            style={{
              listStyle: "none",
              margin: 0,
              padding: 0,
              display: "grid",
              gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
              gap: r.def.layout === "list" ? (compact ? 8 : 16) : compact ? 8 : 14,
            }}
          >
            {list.map((item) => (
              <li
                key={item._id}
                style={
                  r.def.layout === "list"
                    ? {}
                    : {
                        background: r.pal.surface,
                        border: border === "none" ? `1px solid ${r.pal.divider}` : border,
                        borderRadius: r.radius.card,
                        padding: compact ? 8 : 16,
                        boxShadow:
                          r.def.border === "thick" ? `4px 4px 0 ${r.pal.divider}` : "none",
                      }
                }
              >
                <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                  <span style={{ fontFamily: r.font.head, fontWeight: r.font.weight, overflowWrap: "anywhere" }}>
                    {item.name}
                  </span>
                  {r.def.leaders ? (
                    <span aria-hidden="true" style={{ flex: 1, borderBottom: `1px dotted ${r.pal.muted}`, transform: "translateY(-3px)", minWidth: 12 }} />
                  ) : (
                    <span style={{ flex: 1 }} />
                  )}
                  <Price r={r} value={item.price} />
                </div>
                <p style={{ margin: "2px 0 0", color: r.pal.muted, fontSize: "0.9em" }}>
                  {item.description}
                </p>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </article>
  );
}
