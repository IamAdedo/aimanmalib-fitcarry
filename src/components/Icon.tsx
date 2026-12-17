// One drawn icon set: 24 × 24 grid, 1.75 stroke, round joins. Decorative unless given a label.
const PATHS: Record<string, string> = {
  // appliance groups
  lighting: "M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3Z",
  cooling: "M12 12c0-3 1-6 4-6s3 3 0 4.5L12 12Zm0 0c3 0 6 1 6 4s-3 3-4.5 0L12 12Zm0 0c0 3-1 6-4 6s-3-3 0-4.5L12 12Zm0 0c-3 0-6-1-6-4s3-3 4.5 0L12 12Z",
  entertainment: "M3 6h18v11H3zM8 21h8M12 17v4",
  office: "M4 6h16v10H4zM2 19h20",
  kitchen: "M6 3h12v18H6zM6 10h12M9 6v1.5M9 13v3",
  laundry: "M4 16c0-4 3-8 9-8h3l4 8Zm0 0h16M9 12h2",
  water: "M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11Z",
  security: "M3 8h13l2 3-2 3H3zM16 11h5M7 14v4h4",
  personal: "M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0zM12 17v4",
  // quote categories
  inverter: "M4 4h16v16H4zM8 12c1-2.5 2-2.5 3 0s2 2.5 3 0 2-2.5 3 0",
  battery: "M3 8h16v10H3zM19 11h2v4h-2M7 13h4M9 11v4M14 13h2",
  panel: "M4 5h16l-2 10H6zM12 5v10M5 10h14M12 15v5M8 20h8",
  protection: "M12 3 4.5 6v5.5c0 4.5 3.2 8.2 7.5 9.5 4.3-1.3 7.5-5 7.5-9.5V6Z M13 7l-3 5h4l-3 5",
  other: "M5 12h.01M12 12h.01M19 12h.01",
  // statuses
  pass: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM8 12.5l2.7 2.7L16 9.8",
  warn: "M10.3 4.3 2.6 18a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 4.3a2 2 0 0 0-3.4 0ZM12 9.5v4.5M12 17.5h.01",
  fail: "M8.3 3h7.4L21 8.3v7.4L15.7 21H8.3L3 15.7V8.3ZM9 9l6 6M15 9l-6 6",
  neutral: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 11v5M12 8h.01",
  // actions
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  remove: "M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3",
  back: "M15 5l-7 7 7 7",
  next: "M9 5l7 7-7 7",
  down: "M5 9l7 7 7-7",
  copy: "M8 8h12v12H8zM4 16V4h12",
  chat: "M4 20l1.4-4A8 8 0 1 1 8 18.6Z M9 10h6M9 13h4",
  sun: "M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10ZM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4",
  camera: "M4 8h3.5L9 5.5h6L16.5 8H20v11H4zM12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z",
  upload: "M6 3h8l4 4v14H6zM14 3v4h4M12 18v-7M9 13.5l3-3 3 3",
  paste: "M8 5H6v16h12V5h-2M9 3h6v4H9zM9 12h6M9 15.5h6M9 19h3",
  link: "M10 14a4 4 0 0 0 5.7 0l3.6-3.6a4 4 0 0 0-5.7-5.7L12 6.3M14 10a4 4 0 0 0-5.7 0l-3.6 3.6a4 4 0 0 0 5.7 5.7l1.6-1.6",
  play: "M7 4.5v15l12.5-7.5Z",
  pause: "M7 5h3.5v14H7zM13.5 5H17v14h-3.5z",
  moon: "M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z",
  globe: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM3.5 9h17M3.5 15h17M12 3c-2.4 2.5-3.5 5.5-3.5 9s1.1 6.5 3.5 9c2.4-2.5 3.5-5.5 3.5-9S14.4 5.5 12 3Z",
};

export type IconName = keyof typeof PATHS;

export function Icon({ name, label, className }: { name: string; label?: string; className?: string }) {
  const d = PATHS[name] ?? PATHS.other;
  return (
    <svg
      className={className ? `icon ${className}` : "icon"}
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      <path d={d} />
    </svg>
  );
}
