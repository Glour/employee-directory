const paths = {
  people: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.9M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm8-7.9a4 4 0 0 1 0 7.8',
  personAdd: 'M15 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2m6-10a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm10-3v6m-3-3h6',
  personCard: 'M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm7 5a2 2 0 1 0-4 0 2 2 0 0 0 4 0Zm1 6a3 3 0 0 0-6 0m9-6h3m-3 4h3',
  departments: 'M12 9v5m-6 2v-2h12v2M9 4h6v5H9zM3 16h6v4H3zm12 0h6v4h-6z',
  briefcase: 'M5 8h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2Zm4 0V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2m-12 5h18m-9 0v2',
  code: 'm8 6-6 6 6 6m8-12 6 6-6 6m-2-14-4 16',
  chart: 'M3 3v16a2 2 0 0 0 2 2h16M8 16v-3m5 3V9m5 7V5',
  tool: 'M14.4 6.6a4.5 4.5 0 0 0-5.8 5.8l-5 5a2.1 2.1 0 0 0 3 3l5-5a4.5 4.5 0 0 0 5.8-5.8l-2.7 2.7-3-3 2.7-2.7Z',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z',
  rows: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  search: 'm21 21-4.3-4.3M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z',
  plus: 'M12 5v14M5 12h14',
  close: 'm6 6 12 12M18 6 6 18',
  arrow: 'M5 12h14m-6-6 6 6-6 6',
  chevron: 'm6 9 6 6 6-6',
  logout: 'M11 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h6m4-12 4 4-4 4m4-4H9',
  copy: 'M8 8h11v13H8zM15 8V3H3v12h5',
  check: 'm5 12 4 4L19 6',
  reset: 'M3 11a9 9 0 1 1 1.65 6.2M3 5v6h6',
  command: 'M9 7a2.5 2.5 0 1 0-2.5 2.5h11A2.5 2.5 0 1 0 15 7v10a2.5 2.5 0 1 0 2.5-2.5h-11A2.5 2.5 0 1 0 9 17V7Z',
  email: 'M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm-2 3 10 5 10-5',
  lock: 'M6 10h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2Zm2 0V7a4 4 0 1 1 8 0v3m-4 5v2',
  eye: 'M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12Zm10-2.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z',
  eyeOff: 'm3 3 18 18M10.6 6.1 12 6c6.4 0 10 6 10 6a17 17 0 0 1-3 3.2M6.2 7.7A17.2 17.2 0 0 0 2 12s3.6 6 10 6c1.6 0 3-.4 4.2-1M10.2 10.2a2.5 2.5 0 0 0 3.6 3.6',
  login: 'M14 4h5a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-5m-4-12 4 4-4 4m4-4H3',
} as const;

export type IconName = keyof typeof paths;

export function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d={paths[name]} />
    </svg>
  );
}

export function EmptyDirectoryIllustration() {
  return (
    <svg className="empty-illustration" width="84" height="58" viewBox="0 0 84 58" fill="none" aria-hidden="true">
      <rect x="6" y="4" width="58" height="39" rx="8" fill="var(--accent-soft)" />
      <rect x="14" y="11" width="51" height="35" rx="7" fill="var(--surface)" stroke="#9bafbf" strokeWidth="1.5" />
      <path d="M30 27a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 11v-1a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1m7-16h12m-12 6h8" stroke="#54718a" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="60" cy="38" r="10" fill="var(--surface)" stroke="var(--accent)" strokeWidth="1.8" />
      <path d="m67 45 8 8" stroke="var(--accent)" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}
