function Icon({ size = 16, children }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export const CheckIcon = props => <Icon {...props}><path d="M5 12l5 5L20 7" /></Icon>;
export const CloseIcon = props => <Icon {...props}><path d="M6 6l12 12M18 6L6 18" /></Icon>;
export const ChevronLeftIcon = props => <Icon {...props}><path d="M15 18l-6-6 6-6" /></Icon>;
export const ChevronRightIcon = props => <Icon {...props}><path d="M9 6l6 6-6 6" /></Icon>;
export const ChevronDownIcon = props => <Icon {...props}><path d="M6 9l6 6 6-6" /></Icon>;
export const NoteIcon = props => (
  <Icon {...props}><path d="M4 5h16v11H9l-5 4V5z" /></Icon>
);
export const EyeIcon = props => (
  <Icon {...props}>
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" />
    <circle cx="12" cy="12" r="3" />
  </Icon>
);
export const EyeOffIcon = props => (
  <Icon {...props}>
    <path d="M3 3l18 18" />
    <path d="M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a18 18 0 0 1-3.2 4.1M6.5 6.6A18 18 0 0 0 2 12s3.5 7 10 7a10 10 0 0 0 4.6-1.1" />
    <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
  </Icon>
);

export const ClockIcon = props => (
  <Icon {...props}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></Icon>
);
export const TimelineIcon = props => (
  <Icon {...props}><path d="M4 6h9M4 12h14M4 18h6" /></Icon>
);
export const CardIcon = props => (
  <Icon {...props}><rect x="3" y="5.5" width="18" height="13" rx="2.5" /><path d="M3 10h18M7 15h3" /></Icon>
);
export const RepeatIcon = props => (
  <Icon {...props}><path d="M17 2l4 4-4 4" /><path d="M3 11V9a3 3 0 0 1 3-3h15" /><path d="M7 22l-4-4 4-4" /><path d="M21 13v2a3 3 0 0 1-3 3H3" /></Icon>
);
