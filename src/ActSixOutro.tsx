import React from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type { FilmVariant } from "./UnifiedFiveActFilm";

export interface ActSixOutroProps {
  variant: FilmVariant;
}

interface SlideCopy {
  start: number;
  end: number;
  badge: string;
  headline: string;
  body: string;
}

const TOKENPOCKET_SLIDES: SlideCopy[] = [
  {
    start: 0,
    end: 110,
    badge: "01 / 03  •  SOLANA",
    headline: "Solana Fee Flexibility",
    body: "Pay Solana network fees with supported tokens (SOL, USDT, or USDC). Review live fee before confirming.",
  },
  {
    start: 110,
    end: 220,
    badge: "02 / 03  •  EVM & TRON",
    headline: "Alternative Gas on EVM & TRON",
    body: "Ethereum, BNB Chain, Base, Polygon, Arbitrum & TRON — pay network fees with stablecoins like USDT/USDD.",
  },
  {
    start: 220,
    end: 325,
    badge: "03 / 03  •  SUBSIDIES",
    headline: "Zero-Gas & Daily Subsidy",
    body: "Eligible same-network free stablecoin transfers + TRON Daily Transfer Subsidy (limited daily pool).",
  },
];

const TRANSIT_SLIDES: SlideCopy[] = [
  {
    start: 0,
    end: 110,
    badge: "01 / 03  •  MULTICHAIN",
    headline: "31 Blockchains. One Screen.",
    body: "Swaps & cross-chain bridges across Solana, Ethereum, BNB Chain, Bitcoin & more.",
  },
  {
    start: 110,
    end: 220,
    badge: "02 / 03  •  WORKFLOW",
    headline: "Full Trading Workflow",
    body: "Swap, Bridge, Limit Orders & Perpetuals — built to cut tab-switching friction.",
  },
  {
    start: 220,
    end: 325,
    badge: "03 / 03  •  PRICING",
    headline: "0.3% Base Aggregation Fee",
    body: "Upfront, transparent pricing on multichain trades (e.g., $0.30 on a $100 trade). TPT/xTPT discounts apply.",
  },
];

const END_COPY: Record<
  FilmVariant,
  { brand: string; tagline: string; footer: string }
> = {
  tokenpocket: {
    brand: "TokenPocket",
    tagline: "Holiday Creator Challenge  •  Transfer Features",
    footer:
      "Educational only. Verify live fees & networks in-app. Never share seed phrases.",
  },
  transit: {
    brand: "Transit Finance",
    tagline: "Cross-Chain DEX Aggregator",
    footer:
      "Not financial advice. Verify routes, fees & contracts before trading.",
  },
};

const BG_COLOR = "#0b121c";
const ACCENT = "#ffb347";
const ACCENT_SOFT = "rgba(255, 179, 71, 0.14)";
const ACCENT_BORDER = "rgba(255, 179, 71, 0.42)";
const TEXT_PRIMARY = "#f8fafc";
const TEXT_MUTED = "#cbd5e1";
const TEXT_FOOTER = "#94a3b8";

const EndMark: React.FC<{ variant: FilmVariant }> = ({ variant }) => {
  if (variant === "transit") {
    return (
      <svg width={132} height={132} viewBox="0 0 132 132" fill="none">
        <rect
          x={6}
          y={6}
          width={120}
          height={120}
          rx={28}
          stroke={ACCENT_BORDER}
          strokeWidth={2}
          fill="rgba(255,179,71,0.06)"
        />
        <path
          d="M 38 92 L 38 56 A 28 28 0 0 1 94 56 L 94 92"
          stroke="#ffd28a"
          strokeWidth={4}
          strokeLinecap="round"
        />
        <line
          x1={50}
          y1={82}
          x2={82}
          y2={82}
          stroke={ACCENT}
          strokeWidth={3}
          strokeLinecap="round"
        />
        <circle cx={66} cy={56} r={7.5} fill="#fff3d1" />
      </svg>
    );
  }

  return (
    <svg width={132} height={132} viewBox="0 0 132 132" fill="none">
      <rect
        x={6}
        y={6}
        width={120}
        height={120}
        rx={28}
        stroke={ACCENT_BORDER}
        strokeWidth={2}
        fill="rgba(255,179,71,0.06)"
      />
      <path
        d="M 66 28 L 100 43 L 100 72 C 100 92 84 106 66 112 C 48 106 32 92 32 72 L 32 43 Z"
        stroke="#ffd28a"
        strokeWidth={3.6}
        strokeLinejoin="round"
      />
      <path
        d="M 66 47 L 80 65 L 66 84 L 52 65 Z"
        fill="rgba(255,179,71,0.24)"
        stroke="#fff3d1"
        strokeWidth={2.4}
        strokeLinejoin="round"
      />
    </svg>
  );
};

export const ActSixOutro: React.FC<ActSixOutroProps> = ({ variant }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const slides =
    variant === "tokenpocket" ? TOKENPOCKET_SLIDES : TRANSIT_SLIDES;
  const endCopy = END_COPY[variant];

  // Overall smooth entry from silent Act 5
  const containerOpacity = interpolate(frame, [0, 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Subtle ambient sanctuary glow drift
  const glowShiftY = interpolate(frame, [0, 360], [-18, 22], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Top progress rail across frames 0..325
  const overallProgress = interpolate(frame, [0, 325], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // End card timing (325..360)
  const endEnter = spring({
    frame: Math.max(0, frame - 325),
    fps,
    config: { damping: 18, stiffness: 120, mass: 0.9 },
  });
  const endOpacity = interpolate(frame, [323, 335], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const endTranslateY = interpolate(endEnter, [0, 1], [32, 0]);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: BG_COLOR,
        opacity: containerOpacity,
        fontFamily:
          'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        color: TEXT_PRIMARY,
        overflow: "hidden",
      }}
    >
      {/* Ambient Sanctuary Radial Glow */}
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: "44%",
          width: 920,
          height: 920,
          transform: `translate(-50%, calc(-50% + ${glowShiftY}px))`,
          background:
            "radial-gradient(circle, rgba(255,179,71,0.16) 0%, rgba(255,179,71,0.05) 38%, rgba(11,18,28,0) 72%)",
          pointerEvents: "none",
        }}
      />

      {/* Subtle Architectural Frame Lines */}
      <div
        style={{
          position: "absolute",
          top: 96,
          left: 72,
          right: 72,
          bottom: 96,
          border: "1px solid rgba(248,250,252,0.08)",
          borderRadius: 32,
          pointerEvents: "none",
        }}
      />

      {/* Top Header + Progress */}
      <div
        style={{
          position: "absolute",
          top: 148,
          left: 120,
          right: 120,
          display: "flex",
          flexDirection: "column",
          gap: 20,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontSize: 28,
            fontWeight: 600,
            letterSpacing: "0.14em",
            textTransform: "uppercase",
            color: ACCENT,
          }}
        >
          <span>{endCopy.brand}</span>
          <span style={{ color: TEXT_FOOTER, fontWeight: 500 }}>
            {frame < 325 ? "KEY DETAILS" : "SUMMARY"}
          </span>
        </div>

        <div
          style={{
            width: "100%",
            height: 4,
            backgroundColor: "rgba(248,250,252,0.12)",
            borderRadius: 999,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              width: `${(overallProgress * 100).toFixed(2)}%`,
              height: "100%",
              backgroundColor: ACCENT,
              borderRadius: 999,
            }}
          />
        </div>
      </div>

      {/* Main Feature Slides (0–110, 110–220, 220–325) */}
      {slides.map((slide, index) => {
        const localFrame = frame - slide.start;
        const duration = slide.end - slide.start;

        if (localFrame < -6 || localFrame > duration + 8) {
          return null;
        }

        const enterSpring = spring({
          frame: Math.max(0, localFrame),
          fps,
          config: { damping: 20, stiffness: 130, mass: 0.9 },
        });

        const fadeIn = interpolate(localFrame, [0, 14], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
        const fadeOut = interpolate(
          localFrame,
          [duration - 14, duration],
          [1, 0],
          {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }
        );

        const opacity = Math.min(fadeIn, fadeOut);
        const slideInY = interpolate(enterSpring, [0, 1], [44, 0]);
        const slideOutY = interpolate(
          localFrame,
          [duration - 14, duration],
          [0, -24],
          {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }
        );

        return (
          <div
            key={slide.badge}
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              paddingLeft: 120,
              paddingRight: 120,
              opacity,
              transform: `translateY(${(slideInY + slideOutY).toFixed(2)}px)`,
            }}
          >
            {/* Amber Pill Badge */}
            <div
              style={{
                alignSelf: "flex-start",
                padding: "14px 26px",
                borderRadius: 999,
                backgroundColor: ACCENT_SOFT,
                border: `1.5px solid ${ACCENT_BORDER}`,
                color: ACCENT,
                fontSize: 26,
                fontWeight: 700,
                letterSpacing: "0.1em",
                marginBottom: 42,
              }}
            >
              {slide.badge}
            </div>

            {/* Thin Gold Accent Rule */}
            <div
              style={{
                width: 96,
                height: 5,
                backgroundColor: ACCENT,
                borderRadius: 999,
                marginBottom: 34,
              }}
            />

            {/* Headline */}
            <h1
              style={{
                margin: 0,
                fontSize: 76,
                lineHeight: 1.08,
                fontWeight: 800,
                letterSpacing: "-0.025em",
                color: TEXT_PRIMARY,
                marginBottom: 38,
              }}
            >
              {slide.headline}
            </h1>

            {/* Body Copy */}
            <p
              style={{
                margin: 0,
                fontSize: 42,
                lineHeight: 1.42,
                fontWeight: 400,
                color: TEXT_MUTED,
                maxWidth: 840,
              }}
            >
              {slide.body}
            </p>

            {/* Step Indicator Dots */}
            <div
              style={{
                display: "flex",
                gap: 16,
                marginTop: 72,
              }}
            >
              {[0, 1, 2].map((dot) => (
                <div
                  key={dot}
                  style={{
                    width: dot === index ? 48 : 14,
                    height: 14,
                    borderRadius: 999,
                    backgroundColor:
                      dot === index ? ACCENT : "rgba(248,250,252,0.22)",
                  }}
                />
              ))}
            </div>
          </div>
        );
      })}

      {/* Final Brand End Mark & Compliance Footer (325–360) */}
      {frame >= 322 && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            paddingLeft: 112,
            paddingRight: 112,
            textAlign: "center",
            opacity: endOpacity,
            transform: `translateY(${endTranslateY.toFixed(2)}px)`,
          }}
        >
          <EndMark variant={variant} />

          <div
            style={{
              marginTop: 42,
              fontSize: 66,
              fontWeight: 800,
              letterSpacing: "-0.02em",
              color: TEXT_PRIMARY,
            }}
          >
            {endCopy.brand}
          </div>

          <div
            style={{
              marginTop: 18,
              fontSize: 30,
              fontWeight: 500,
              letterSpacing: "0.06em",
              textTransform: "uppercase",
              color: ACCENT,
            }}
          >
            {endCopy.tagline}
          </div>
        </div>
      )}

      {/* Persistent Minimal Disclaimer Footer */}
      <div
        style={{
          position: "absolute",
          bottom: 142,
          left: 112,
          right: 112,
          textAlign: "center",
          fontSize: 25,
          lineHeight: 1.4,
          color: TEXT_FOOTER,
          fontWeight: 400,
        }}
      >
        {endCopy.footer}
      </div>
    </AbsoluteFill>
  );
};
