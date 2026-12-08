import { useCallback, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent, ReactNode } from "react";

import "./tab-bar.css";

export type TabItem = {
  id: string;
  label: ReactNode;
  // A tab that is shown but cannot be opened.
  disabled?: boolean;
};

type TabBarProps = {
  label: string;
  tabs: TabItem[];
  value: string;
  onChange: (id: string) => void;
  // The tab and its panel are named from this, as `<prefix>-tab-<id>` and
  // `<prefix>-panel-<id>`.
  idPrefix: string;
  className?: string;
};

type Indicator = { x: number; y: number; width: number };

// A row of tabs with one amber indicator, shared by all of them: it slides to
// the tab that opens and takes its width, instead of vanishing and returning.
export function TabBar({
  label,
  tabs,
  value,
  onChange,
  idPrefix,
  className = "",
}: TabBarProps) {
  const list = useRef<HTMLDivElement>(null);
  const buttons = useRef<Record<string, HTMLButtonElement | null>>({});
  const [indicator, setIndicator] = useState<Indicator | null>(null);
  // The first position is set, not travelled to.
  const [moves, setMoves] = useState(false);
  const enabled = tabs.filter(({ disabled }) => !disabled);

  const measure = useCallback(() => {
    const active = buttons.current[value];

    if (!active) {
      setIndicator(null);
      return;
    }

    // The tab's bottom border is where the indicator sits, wherever the row
    // wraps.
    setIndicator({
      x: active.offsetLeft,
      y: active.offsetTop + active.offsetHeight - 2,
      width: active.offsetWidth,
    });
  }, [value]);

  useLayoutEffect(() => {
    measure();
  }, [measure, tabs]);

  // Moves are animated only after the first placement has been painted.
  useLayoutEffect(() => {
    const frame = requestAnimationFrame(() => setMoves(true));

    return () => cancelAnimationFrame(frame);
  }, []);

  // The row can change size on a resize or when the font arrives.
  useLayoutEffect(() => {
    const observer = new ResizeObserver(measure);

    if (list.current) observer.observe(list.current);
    for (const button of Object.values(buttons.current)) {
      if (button) observer.observe(button);
    }
    void document.fonts?.ready.then(measure);

    return () => observer.disconnect();
  }, [measure, tabs]);

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const index = enabled.findIndex(({ id }) => id === value);
    let next: TabItem | undefined;

    switch (event.key) {
      case "ArrowLeft":
        next = enabled[(index - 1 + enabled.length) % enabled.length];
        break;
      case "ArrowRight":
        next = enabled[(index + 1) % enabled.length];
        break;
      case "Home":
        next = enabled[0];
        break;
      case "End":
        next = enabled.at(-1);
        break;
      default:
        return;
    }

    event.preventDefault();

    if (next) {
      onChange(next.id);
      buttons.current[next.id]?.focus();
    }
  }

  return (
    <div
      aria-label={label}
      className={`tab-bar border-border-default relative flex flex-wrap gap-x-6 border-b text-sm ${className}`}
      ref={list}
      role="tablist"
    >
      {tabs.map(({ id, label: text, disabled }) => {
        const active = id === value;

        return (
          <button
            aria-controls={disabled ? undefined : `${idPrefix}-panel-${id}`}
            aria-selected={active}
            className={`tab-bar-tab -mb-px border-b-2 border-transparent py-2.5 ${
              active ? "text-brand-navy font-medium" : "text-text-secondary"
            } ${disabled ? "" : "hover:text-brand-navy"}`}
            data-active={active}
            disabled={disabled}
            id={`${idPrefix}-tab-${id}`}
            key={id}
            onClick={() => onChange(id)}
            onKeyDown={onKeyDown}
            ref={(element) => {
              buttons.current[id] = element;
            }}
            role="tab"
            tabIndex={active ? 0 : -1}
            type="button"
          >
            {text}
          </button>
        );
      })}
      {indicator ? (
        <span
          aria-hidden="true"
          className="tab-bar-indicator"
          data-moves={moves}
          style={
            {
              "--x": `${indicator.x}px`,
              "--y": `${indicator.y}px`,
              "--w": `${indicator.width}px`,
            } as CSSProperties
          }
        />
      ) : null}
    </div>
  );
}
