import { useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";

import { LineIcon } from "@/shared/components/line-icon";

import "./erp-circuit.css";

// The picture follows the real state of the send and never drives it.
// - pending: the request is open; the pulse crosses the circuit, then keeps a
//   quiet movement, with no sign of progress, until the answer arrives.
// - confirmed: the ERP accepted the order.
// - failed: the send stopped and the circuit returns to rest.
// - unknown: the send has no known result, so nothing is claimed about it.
export type CircuitPhase = "pending" | "confirmed" | "failed" | "unknown";

// Where the pulse is on the trace (0 to 1) when it reaches each node.
const nodes = [
  { x: 0, y: 48, at: 0 },
  { x: 40, y: 20, at: 0.142 },
  { x: 100, y: 76, at: 0.383 },
  { x: 160, y: 48, at: 0.567 },
  { x: 210, y: 24, at: 0.72 },
  { x: 260, y: 48, at: 0.875 },
  { x: 320, y: 48, at: 1 },
];

const route = "M0 48H40V20H100V76H160V48H210V24H260V48H320";

// How long the pulse takes to cross the circuit.
const TRAVEL_MS = 700;
// A first frame at rest, so that the circuit is seen to wake up.
const WAKE_MS = 80;

function Badge({ phase }: { phase: CircuitPhase }) {
  return (
    <span aria-hidden="true" className="erp-badge" data-kind={phase}>
      <svg viewBox="0 0 24 24">
        {phase === "confirmed" ? (
          <path d="M6.5 12.5l3.5 3.5 7.5-8" />
        ) : (
          <path d="M12 7v6M12 17h.01" />
        )}
      </svg>
    </span>
  );
}

type ErpCircuitProps = {
  phase: CircuitPhase;
  // Names the order on the left module.
  orderLabel: string;
  title: string;
  description?: ReactNode;
};

export function ErpCircuit({
  phase,
  orderLabel,
  title,
  description,
}: ErpCircuitProps) {
  const root = useRef<HTMLDivElement>(null);
  const woke = useRef<number>(undefined);
  // Only an answer that arrives while this is on screen is celebrated.
  const [live, setLive] = useState(phase === "pending");
  const [armed, setArmed] = useState(phase !== "pending");
  const previous = useRef(phase);

  // A new try wakes the circuit again from rest.
  useLayoutEffect(() => {
    if (phase === "pending" && previous.current !== "pending") {
      setLive(true);
      setArmed(false);
    }

    previous.current = phase;
  }, [phase]);

  useLayoutEffect(() => {
    if (armed) return;

    const timer = window.setTimeout(() => {
      woke.current = performance.now();
      setArmed(true);
    }, WAKE_MS);

    return () => window.clearTimeout(timer);
  }, [armed]);

  // The answer waits for the pulse to arrive instead of cutting it short.
  useLayoutEffect(() => {
    if (phase !== "confirmed") return;

    const elapsed =
      woke.current === undefined ? TRAVEL_MS : performance.now() - woke.current;

    root.current?.style.setProperty(
      "--arrive",
      `${Math.max(0, TRAVEL_MS - elapsed)}ms`,
    );
  }, [phase]);

  return (
    <div
      className="erp-circuit"
      data-armed={armed}
      data-live={live}
      data-phase={phase}
      ref={root}
    >
      <div aria-hidden="true" className="erp-stage">
        <div className="erp-module erp-order">
          <LineIcon name="fileText" size="size-7 sm:size-10" tone="navy" />
          <span>{orderLabel}</span>
        </div>
        <svg className="erp-wires" viewBox="0 0 320 96">
          <g className="erp-stubs">
            <path d="M40 20H14" />
            <path d="M100 76V90H128" />
            <path d="M210 48H236V66" />
            <path d="M260 24H284V10" />
          </g>
          <path className="erp-trace" d={route} />
          <path className="erp-trail" d={route} pathLength={100} />
          <path className="erp-pulse" d={route} pathLength={100} />
          {nodes.map(({ x, y, at }) => (
            <circle
              className="erp-node"
              cx={x}
              cy={y}
              key={`${x}-${y}`}
              r={x === 0 || x === 320 ? 3.5 : 3}
              style={{ "--at": at } as CSSProperties}
            />
          ))}
        </svg>
        <div className="erp-module erp-target">
          <svg
            className="erp-server"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.75"
            viewBox="0 0 24 24"
          >
            <path d="M12 8c4.4 0 8-1.3 8-3s-3.6-3-8-3-8 1.3-8 3 3.6 3 8 3ZM4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" />
          </svg>
          <span>ERP</span>
          {phase === "pending" ? null : <Badge phase={phase} />}
        </div>
      </div>
      <div className="erp-copy" role="status">
        <p className="erp-title">{title}</p>
        {description ? <p className="erp-description">{description}</p> : null}
      </div>
    </div>
  );
}
