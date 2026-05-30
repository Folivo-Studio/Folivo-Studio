/**
 * Folivo logo lockup — mark + wordmark, always horizontal.
 *
 * size="default"  SVG 32×32, font 22px, gap 10px  (auth pages, hero contexts)
 * size="nav"      SVG 18×18, font 13px, gap 7px   (top bar, small UI contexts)
 */

interface LogoProps {
  size?: "default" | "nav";
}

export default function Logo({ size = "default" }: LogoProps) {
  const isNav = size === "nav";

  const svgSize  = isNav ? 18 : 32;
  const fontSize = isNav ? 13 : 22;
  const gap      = isNav ? 7  : 10;

  return (
    <div style={{ display: "flex", alignItems: "center", gap }}>
      <svg
        width={svgSize}
        height={svgSize}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden
        style={{ flexShrink: 0 }}
      >
        {/* Background */}
        <rect width="36" height="36" rx="8" fill="#0E1118" />
        {/* Left — tall sage green bar */}
        <rect x="6" y="5" width="11" height="26" rx="3" fill="#6B9080" />
        {/* Top right — cream block */}
        <rect x="20" y="5" width="10" height="12" rx="3" fill="#E8EEE9" />
        {/* Bottom right — slate block */}
        <rect x="20" y="20" width="10" height="11" rx="3" fill="#3D4555" />
      </svg>

      <span
        style={{
          fontFamily: "'Plus Jakarta Sans', sans-serif",
          fontSize,
          fontWeight: 500,
          letterSpacing: "-0.02em",
          lineHeight: 1,
          color: "#0E1118",
          whiteSpace: "nowrap",
        }}
      >
        folivo<span style={{ color: "#6B9080" }}>.</span>
      </span>
    </div>
  );
}
