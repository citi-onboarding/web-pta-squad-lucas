import { useId } from "react";
import type { CSSProperties } from "react";

import { classificationLabels } from "../lib/classification-labels";
import type { TriageResult } from "../types/triage";
import "./triage-processing.css";

// The picture follows the real state of the analysis and never drives it.
// While the single answer is awaited it is indeterminate: the reading line and
// the pulses loop, and no module claims anything. Once the answer is in, the
// modules show what it actually holds.
type TriageProcessingProps = {
  fileName: string;
  // Null while the analysis is open.
  result: TriageResult | null;
};

// Where each trace meets its node, as a share of the pulse's way.
const traces = [
  { d: "M0 120H20V36H88", delay: 0, nodes: [{ x: 20, y: 36, at: 0.3 }] },
  { d: "M0 120H88", delay: 330, nodes: [{ x: 44, y: 120, at: 0.5 }] },
  { d: "M0 120H20V204H88", delay: 660, nodes: [{ x: 20, y: 204, at: 0.3 }] },
];

const ends = [36, 120, 204];

function customerSummary(decision: TriageResult["customer"]) {
  if (decision.outcome === "confirmed" && decision.match) {
    return decision.match.name;
  }

  if (decision.outcome === "needs_choice") {
    return `${decision.options.length} clientes possíveis`;
  }

  return "Sem correspondência";
}

function notesSummary(notes: string[]) {
  if (notes.length === 0) return "Nenhuma observação";

  return `${notes.length} ${notes.length === 1 ? "ponto" : "pontos"} de atenção`;
}

function Module({
  index,
  label,
  value,
}: {
  index: number;
  label: string;
  value: string | null;
}) {
  return (
    <div
      className="tp-module"
      data-filled={value !== null}
      style={{ "--i": index } as CSSProperties}
    >
      <p className="tp-label">{label}</p>
      <div className="tp-body">
        <div className="tp-skeleton">
          <span />
          <span />
        </div>
        <p className="tp-value">{value}</p>
      </div>
    </div>
  );
}

export function TriageProcessing({ fileName, result }: TriageProcessingProps) {
  const gradient = useId();
  const clip = useId();
  const done = result !== null;

  return (
    <section
      aria-label="Análise do documento"
      className="tp"
      data-phase={done ? "done" : "reading"}
    >
      <div aria-hidden="true" className="tp-stage">
        <svg className="tp-doc" viewBox="-8 -8 128 160">
          <defs>
            <linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#f4a524" stopOpacity="0" />
              <stop offset="1" stopColor="#f4a524" stopOpacity="0.2" />
            </linearGradient>
            <clipPath id={clip}>
              <rect height="144" rx="6" width="112" />
            </clipPath>
          </defs>
          <rect className="tp-page" height="144" rx="6" width="112" />
          <g className="tp-markers">
            <path d="M-6 8V-1A5 5 0 0 1 -1 -6H8" />
            <path d="M118 8V-1A5 5 0 0 0 113 -6H104" />
            <path d="M-6 136v9a5 5 0 0 0 5 5H8" />
            <path d="M118 136v9a5 5 0 0 1 -5 5H104" />
          </g>
          <g className="tp-lines">
            <rect
              className="tp-title"
              height="6"
              rx="3"
              width="52"
              x="14"
              y="16"
            />
            <rect height="4" rx="2" width="84" x="14" y="36" />
            <rect height="4" rx="2" width="78" x="14" y="48" />
            <rect height="4" rx="2" width="84" x="14" y="60" />
            <rect height="4" rx="2" width="60" x="14" y="72" />
            <rect height="4" rx="2" width="82" x="14" y="92" />
            <rect height="4" rx="2" width="70" x="14" y="104" />
            <rect height="4" rx="2" width="44" x="14" y="116" />
          </g>
          <g clipPath={`url(#${clip})`}>
            <g className="tp-scan">
              <rect
                fill={`url(#${gradient})`}
                height="36"
                width="112"
                y="-36"
              />
              <rect className="tp-scan-line" height="2" rx="1" width="112" />
            </g>
          </g>
        </svg>

        <svg className="tp-wires" viewBox="0 0 88 240">
          {traces.map(({ d, delay, nodes }, index) => (
            <g key={d} style={{ "--delay": `${delay}ms` } as CSSProperties}>
              <path className="tp-trace" d={d} />
              <path
                className="tp-trail"
                d={d}
                pathLength={100}
                style={{ "--i": index } as CSSProperties}
              />
              <path className="tp-pulse" d={d} pathLength={100} />
              {nodes.map(({ x, y, at }) => (
                <circle
                  className="tp-node"
                  cx={x}
                  cy={y}
                  key={`${x}-${y}`}
                  r="3"
                  style={{ "--at": at } as CSSProperties}
                />
              ))}
            </g>
          ))}
          {ends.map((y, index) => (
            <circle
              className="tp-node"
              cx="88"
              cy={y}
              key={y}
              r="3.5"
              style={
                {
                  "--at": 1,
                  "--delay": `${traces[index]?.delay}ms`,
                } as CSSProperties
              }
            />
          ))}
          <circle
            className="tp-node"
            cx="0"
            cy="120"
            r="3.5"
            style={{ "--at": 0 } as CSSProperties}
          />
        </svg>

        <div className="tp-modules">
          <Module
            index={0}
            label="Tipo de documento"
            value={result ? classificationLabels[result.classification] : null}
          />
          <Module
            index={1}
            label="Cliente"
            value={result ? customerSummary(result.customer) : null}
          />
          <Module
            index={2}
            label="Pontos de atenção"
            value={result ? notesSummary(result.notes) : null}
          />
        </div>
      </div>

      <div className="tp-copy" role="status">
        <p className="tp-title-text">
          {done ? (
            <>
              <svg aria-hidden="true" className="tp-check" viewBox="0 0 24 24">
                <path d="M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20ZM8.5 12.5l2.5 2.5 4.5-5" />
              </svg>
              Documento analisado
            </>
          ) : (
            "Analisando documento"
          )}
        </p>
        <p className="tp-sub">
          {done
            ? "Proposta pronta para conferência"
            : "Isso pode levar cerca de um minuto."}
        </p>
        <p className="tp-file" title={fileName}>
          {fileName}
        </p>
      </div>
    </section>
  );
}
