/**
 * HealthLens line icons. Plain inline SVG, so there is no icon package to install.
 * Every icon is drawn on a 24px grid with a 1.8px round stroke and uses currentColor,
 * so it takes the colour of the text around it in light and dark mode alike.
 * Icons are decorative (aria-hidden): the text next to them always carries the meaning.
 */
 
const PATHS = {
  home: ["M3 10.5 12 3l9 7.5", "M5 9.5V20h14V9.5", "M10 20v-6h4v6"],
  compass: ["M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z", "m15.5 8.5-2 5-5 2 2-5z"],
  chart: ["M4 20V4", "M4 20h16", "M8 16v-4M12 16V8M16 16v-6"],
  heart: [
    "M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.6 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z",
    "M7 12h2.5l1.2-2 2 4 1.3-2H17",
  ],
  user: ["M15.5 8a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0z", "M5 20c.7-3.5 3.5-5.5 7-5.5s6.3 2 7 5.5"],
  users: [
    "M12.5 8a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0z",
    "M2.5 20c.6-3.4 3.2-5.5 6.5-5.5s5.9 2.1 6.5 5.5",
    "M16 4.8a3.5 3.5 0 0 1 0 6.4M18.5 14.8c1.6.9 2.7 2.7 3 5.2",
  ],
  shield: ["M12 3 4.5 6v5.5c0 4.6 3.2 8.2 7.5 9.5 4.3-1.3 7.5-4.9 7.5-9.5V6z", "m9 12 2.2 2.2L15.5 10"],
  clipboard: [
    "M7 4.5h10a2 2 0 0 1 2 2V19a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6.5a2 2 0 0 1 2-2z",
    "M9 4.5V3h6v1.5",
    "M8.5 11h7M8.5 15h4.5",
  ],
  scale: [
    "M6.5 3.5h11a3 3 0 0 1 3 3v11a3 3 0 0 1-3 3h-11a3 3 0 0 1-3-3v-11a3 3 0 0 1 3-3z",
    "M8 9a5.5 5.5 0 0 1 8 0l-2.5 2.5a2 2 0 0 0-3 0z",
  ],
  pulse: ["M3 12h4l2-5 4 10 2-5h6"],
  drop: ["M12 3.5s-6 6.6-6 11a6 6 0 0 0 12 0c0-4.4-6-11-6-11z"],
  pill: ["M4.6 14.4 14.4 4.6a3.5 3.5 0 0 1 5 5l-9.8 9.8a3.5 3.5 0 0 1-5-5z", "m9.5 9.5 5 5"],
  alert: ["M12 4 2.8 19.5h18.4z", "M12 10v4.5M12 17.2v.1"],
  check: ["M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z", "m8 12.5 2.8 2.8L16 10"],
  calendar: [
    "M6 5h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z",
    "M4 10h16M8 3v4M16 3v4",
  ],
  logout: ["M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4", "M10 16.5 5.5 12 10 7.5M5.5 12H15"],
} as const;
 
export type IconName = keyof typeof PATHS;
 
export function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return (
    <svg
      className="icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {PATHS[name].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
 
/**
 * Picks an icon from a tile label or card title, so the dashboard views get icons
 * without each one having to name them. The first matching keyword wins; anything
 * unmatched gets the chart icon. Pass `icon` to a widget to override this.
 */
const KEYWORDS: [RegExp, IconName][] = [
  [/medication/i, "pill"],
  [/bmi|weight/i, "scale"],
  [/blood pressure|trend|pulse/i, "pulse"],
  [/a1c|glucose|sugar/i, "drop"],
  [/higher than typical|watch|warning/i, "alert"],
  [/review|setting up|question/i, "clipboard"],
  [/seen|this week|today|date/i, "calendar"],
  [/audit|activity|security/i, "shield"],
  [/models? live/i, "check"],
  [/explore/i, "compass"],
  [/general health|risk|health/i, "heart"],
  [/^age$|^you$/i, "user"],
  [/patient|account|people|roster|users?\b|role/i, "users"],
];
 
export function iconForLabel(text: string): IconName {
  const hit = KEYWORDS.find(([re]) => re.test(text));
  return hit ? hit[1] : "chart";
}
 