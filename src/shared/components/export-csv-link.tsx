// A plain link that makes the browser save the answer as a file. The session
// cookie travels with it, so no request of the application is involved. Drawn
// for the navy header of a block of data.
export function ExportCsvLink({ href }: { href: string }) {
  return (
    <a
      className="inline-flex h-8 shrink-0 items-center justify-center gap-2 rounded-lg border border-white/45 px-3 text-[13px] font-medium whitespace-nowrap text-white transition-colors hover:bg-white/12 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-reduce:transition-none"
      download
      href={href}
    >
      <svg
        aria-hidden="true"
        className="h-4 w-4"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        viewBox="0 0 24 24"
      >
        <path d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14" />
      </svg>
      Exportar CSV
    </a>
  );
}
