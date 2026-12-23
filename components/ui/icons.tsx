import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

function Icon({ children, ...props }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      {children}
    </svg>
  );
}

export function TerminalIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="m7 10 3 3-3 3M13 16h4" />
    </Icon>
  );
}

/** A cell with its fibres: the mark of the site. */
export function NeuronIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="3" fill="currentColor" />
      <path d="M12 9V6L9.5 3M12 6l2.5-2.5M14.7 13.3 18 15l3-1M18 15l.5 3.5M9.3 13.3 6 15l-3-.5M6 15l-1 4M12 15v3l-1.5 3" />
    </Icon>
  );
}

export function MenuIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4 6h16M4 12h16M4 18h16" />
    </Icon>
  );
}

export function RocketIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="m9 15-3-3C7 7 11 3 20 3c0 9-4 13-9 14l-2-2ZM6 12H3l3-4h3M12 17v4l4-3v-3M5 16c-1 1-2 4-2 5 1 0 4-1 5-2" />
      <circle cx="15" cy="8" r="1" />
    </Icon>
  );
}

export function HubIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="3" />
      <circle cx="12" cy="4" r="2" />
      <circle cx="4" cy="10" r="2" />
      <circle cx="20" cy="10" r="2" />
      <circle cx="7" cy="20" r="2" />
      <circle cx="17" cy="20" r="2" />
      <path d="M12 6v3M6 10.5l3 .7M18 10.5l-3 .7M8.2 18.4l2-3.8M15.8 18.4l-2-3.8" />
    </Icon>
  );
}

export function ArrowLeftIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M19 12H5M11 6l-6 6 6 6" />
    </Icon>
  );
}

export function CopyIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M9 3h11v14H9zM5 7v14h11" />
    </Icon>
  );
}

export function LinkIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M9 7H7a5 5 0 0 0 0 10h2M15 7h2a5 5 0 0 1 0 10h-2M8 12h8" />
    </Icon>
  );
}

export function FolderIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M21 11V7H12L10 5H3v14h8M16 14l-3 3 3 3M19 14l3 3-3 3" />
    </Icon>
  );
}

export function FileIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M14 3H6v18h12V7l-4-4ZM9 12h6M9 16h6" />
    </Icon>
  );
}

export function SearchIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <>
        <circle cx="10" cy="10" r="6" />
        <path d="m15 15 5 5" />
      </>
    </Icon>
  );
}
