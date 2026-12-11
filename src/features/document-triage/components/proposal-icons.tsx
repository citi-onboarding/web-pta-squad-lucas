import type { ReactNode } from "react";

// The prototype's line pictures, drawn with the text color and hidden from
// assistive technology.
function Icon({
  size,
  strokeWidth = 1.9,
  className,
  children,
}: {
  size: number;
  strokeWidth?: number;
  className?: string;
  children: ReactNode;
}) {
  return (
    <svg
      aria-hidden="true"
      className={`shrink-0 ${className ?? ""}`}
      fill="none"
      height={size}
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={strokeWidth}
      viewBox="0 0 24 24"
      width={size}
    >
      {children}
    </svg>
  );
}

type IconProps = { className?: string };

export function DocumentIcon({ className }: IconProps) {
  return (
    <Icon className={className} size={13}>
      <path d="M6 3h8l4 4v14H6zM9 13h6M9 17h4" />
    </Icon>
  );
}

export function WarningIcon({
  className,
  size = 15,
}: IconProps & { size?: number }) {
  return (
    <Icon className={className} size={size}>
      <path d="M12 4 2.5 20h19zM12 10v4.5M12 17.5v.01" />
    </Icon>
  );
}

export function CrossIcon({ className }: IconProps) {
  return (
    <Icon className={className} size={14}>
      <path d="M6 6l12 12M18 6 6 18" />
    </Icon>
  );
}

export function SearchIcon({ className }: IconProps) {
  return (
    <Icon className={className} size={16}>
      <path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4" />
    </Icon>
  );
}

export function LockIcon({ className }: IconProps) {
  return (
    <Icon className={className} size={14}>
      <path d="M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4" />
    </Icon>
  );
}

export function CheckIcon({
  className,
  size = 17,
  strokeWidth = 2.4,
  pathClassName,
}: IconProps & {
  size?: number;
  strokeWidth?: number;
  pathClassName?: string;
}) {
  return (
    <Icon className={className} size={size} strokeWidth={strokeWidth}>
      <path className={pathClassName} d="M5 12.5l4.5 4.5L19 7.5" />
    </Icon>
  );
}

export function ArrowRightIcon({ className }: IconProps) {
  return (
    <Icon className={className} size={17} strokeWidth={2.2}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </Icon>
  );
}
