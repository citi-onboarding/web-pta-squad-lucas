import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";

import { LineIcon } from "@/shared/components/line-icon";

import type { SyncState } from "../lib/sync-state";
import "./sync-circuit.css";

// The flow is one way, from the ERP to the portal, so the pulses run from the
// right module to the left one. The picture follows the state the backend
// reports and never invents a step: only "running" moves.
const route = "M160 28H128V12H96V28H64V44H32V28H0";

// Where the pulse is on the trace (0 to 1) when it reaches each node.
const nodes = [
  { x: 160, y: 28, at: 0 },
  { x: 128, y: 12, at: 0.21 },
  { x: 96, y: 28, at: 0.43 },
  { x: 64, y: 44, at: 0.64 },
  { x: 32, y: 28, at: 0.86 },
  { x: 0, y: 28, at: 1 },
];

const labels: Record<SyncState, string> = {
  running: "Sincronização em andamento",
  synced: "Sincronizado",
  failed: "Última sincronização falhou",
  unknown: "Estado desconhecido",
};

function Mark({ state }: { state: SyncState }) {
  return (
    <span aria-hidden="true" className="sc-mark" data-state={state}>
      <svg viewBox="0 0 24 24">
        {state === "synced" ? (
          <path d="M6.5 12.5l3.5 3.5 7.5-8" />
        ) : state === "failed" ? (
          <path d="M12 7v6M12 17h.01" />
        ) : state === "running" ? (
          <path d="M12 4a8 8 0 1 0 8 8" />
        ) : (
          <path d="M8 12h8" />
        )}
      </svg>
    </span>
  );
}

type SyncCircuitProps = {
  state: SyncState;
  // The page panel is larger and sits on navy; the popover is compact.
  variant: "compact" | "large";
};

export function SyncCircuit({ state, variant }: SyncCircuitProps) {
  // A run seen finishing while this is on screen settles once; a state that
  // was already there when it appeared is simply shown.
  const [seenRunning, setSeenRunning] = useState(state === "running");
  const previous = useRef(state);

  useEffect(() => {
    if (state === "running" && previous.current !== "running") {
      setSeenRunning(true);
    }

    previous.current = state;
  }, [state]);

  return (
    <div
      aria-label={labels[state]}
      className="sc"
      data-live={seenRunning && state === "synced"}
      data-state={state}
      data-variant={variant}
      role="img"
    >
      <div className="sc-module sc-portal">
        <LineIcon name="building" size="size-5" />
        <span>DistriLux</span>
      </div>
      <div className="sc-wires-box">
        <svg className="sc-wires" viewBox="0 0 160 56">
          <path className="sc-stub" d="M128 12V4H112" />
          <path className="sc-stub" d="M64 44V52H48" />
          <path className="sc-trace" d={route} />
          <path className="sc-trail" d={route} pathLength={100} />
          <path className="sc-pulse" d={route} pathLength={100} />
          {nodes.map(({ x, y, at }) => (
            <circle
              className="sc-node"
              cx={x}
              cy={y}
              key={`${x}-${y}`}
              r={x === 0 || x === 160 ? 3.2 : 2.6}
              style={{ "--at": at } as CSSProperties}
            />
          ))}
        </svg>
        <Mark state={state} />
      </div>
      <div className="sc-module sc-erp">
        <LineIcon name="database" size="size-5" />
        <span>ERP</span>
      </div>
    </div>
  );
}
