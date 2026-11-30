export function BrandMark() {
  return (
    <div aria-label="DistriLux" className="brand" role="img">
      <svg aria-hidden="true" viewBox="0 0 30 24">
        <rect fill="currentColor" height="2.6" rx="1.3" width="7" y="6.2" />
        <rect
          fill="currentColor"
          height="2.6"
          rx="1.3"
          width="4.5"
          x="2.5"
          y="10.7"
        />
        <rect fill="currentColor" height="2.6" rx="1.3" width="7" y="15.2" />
        <path
          d="M9 2h8.5C24 2 28.5 6.6 28.5 12S24 22 17.5 22H9z"
          fill="currentColor"
        />
        <path
          d="M15.2 7.6 19.6 12l-4.4 4.4"
          fill="none"
          stroke="#0B1633"
          strokeLinecap="square"
          strokeWidth="2.8"
        />
      </svg>
      <span className="word">
        DISTRI<b>LUX</b>
      </span>
    </div>
  );
}
