// Ícones de linha das telas do sistema. São enfeite: o texto ao lado, ou o aria-label, diz o resto
import type { ReactNode } from "react";

const Icon = ({ children }: { children: ReactNode }) => (
  <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
    {children}
  </svg>
);

export const EyeIcon = () => (
  <Icon>
    <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
    <circle cx="12" cy="12" r="3" />
  </Icon>
);

export const CheckIcon = () => (
  <Icon>
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </Icon>
);

// Um traço só, para os que não precisam de mais nada
const PATHS = {
  home: "m4 11 8-7 8 7M6 9.5V20h12V9.5M10 20v-6h4v6",
  overview: "M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z",
  trips: "M4 8.5h16V19H4zM9 8.5V5.5h6v3M4 13h16",
  book: "M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17ZM12 8v8M8 12h8",
  finance: "M4 4v16h16M8.5 16.5v-5M13 16.5v-9M17.5 16.5v-7",
  clock: "M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17ZM12 7.5V12l3 2",
  bell: "M6 17h12l-1.5-2.5V10a4.5 4.5 0 0 0-9 0v4.5zM10 19.5h4",
  cloud: "M7.5 18.5a4 4 0 0 1-.4-8 5 5 0 0 1 9.7-.6 4.3 4.3 0 0 1-.3 8.6z",
  star: "m12 4 2.4 5.2 5.6.7-4.1 3.9 1.1 5.6-5-2.8-5 2.8 1.1-5.6L4 9.9l5.6-.7z",
  mail: "M4 6h16v12.5H4zM4.5 6.5 12 13l7.5-6.5",
  person: "M12 4.5a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7ZM5 20c.4-4 3.2-6 7-6s6.6 2 7 6",
  heart:
    "M12 19.5C6.5 15.8 4 12.8 4 9.6A4.1 4.1 0 0 1 12 8a4.1 4.1 0 0 1 8 1.6c0 3.2-2.5 6.2-8 9.9Z",
  site: "M10 6 4 12l6 6M4 12h16",
  signOut: "M10 4H5v16h5M15 8l4 4-4 4M19 12H9",
  date: "M5 6h14v14H5zM5 10.5h14M9 3.5v4M15 3.5v4",
  place:
    "M12 21s6.5-6 6.5-11a6.5 6.5 0 0 0-13 0c0 5 6.5 11 6.5 11ZM12 7.7a2.3 2.3 0 1 1 0 4.6 2.3 2.3 0 0 1 0-4.6Z",
  people:
    "M9 6a3 3 0 1 1 0 6 3 3 0 0 1 0-6ZM3.5 19c.3-3.2 2.5-5 5.5-5s5.2 1.8 5.5 5M15.5 6.5a2.7 2.7 0 0 1 0 5.2M17 14.5c2 .5 3.2 2 3.5 4.5",
};
export type IconName = keyof typeof PATHS;

export const LineIcon = ({ name }: { name: IconName }) => (
  <Icon>
    <path d={PATHS[name]} />
  </Icon>
);
