import { useId } from "react";

// The prototype's still picture of the scene.
export function StaticScene() {
  const gradientId = useId();

  return (
    <svg
      aria-hidden="true"
      className="still"
      data-testid="static-scene"
      preserveAspectRatio="xMidYMid slice"
      viewBox="0 0 600 560"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#0d1a3c" />
          <stop offset="1" stopColor="#050a18" />
        </linearGradient>
      </defs>
      <rect fill={`url(#${gradientId})`} height="560" width="600" />
      <path
        d="M470 0v150l-40 40v370"
        fill="none"
        opacity=".8"
        stroke="#F4A524"
        strokeWidth="2"
      />
      <rect fill="#0d1838" height="250" width="175" x="425" y="200" />
      <path
        d="M455 255h70l25 25v70l-25 25h-70l-25-25v-70z"
        fill="#13214a"
        stroke="#F4A524"
        strokeOpacity=".7"
      />
      <path d="M490 278l30 17v35l-30 17-30-17v-35z" fill="#070d1e" />
      <circle cx="490" cy="298" fill="#000" r="5" />
      <circle cx="490" cy="327" fill="#000" r="5" />
      <path
        d="M0 400C120 390 170 320 240 314"
        fill="none"
        stroke="#18191e"
        strokeLinecap="round"
        strokeWidth="22"
      />
      <path d="M238 296h28v36h-28z" fill="#e39a20" />
      <path d="M266 288h14v52h-14z" fill="#14161c" />
      <path d="M280 270h90l14 14v60l-14 14h-90z" fill="#F4A524" />
      <path
        d="M318 296l18 18-18 18"
        fill="none"
        stroke="#0B1633"
        strokeWidth="9"
      />
      <rect fill="#cfd3da" height="6" rx="3" width="40" x="384" y="296" />
      <rect fill="#cfd3da" height="6" rx="3" width="40" x="384" y="325" />
    </svg>
  );
}
