export default function Logo({ className = "w-8 h-8" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Maroon Rounded Badge */}
      <rect width="36" height="36" rx="10" fill="#8B1E1E" />
      <rect
        x="0.75"
        y="0.75"
        width="34.5"
        height="34.5"
        rx="9.25"
        stroke="#FBBF24"
        strokeOpacity="0.28"
        strokeWidth="1.5"
      />

      {/* Secondary Gold Speech Bubble (Local / Reply) */}
      <path
        d="M21 15.5H26.5C27.8807 15.5 29 16.6193 29 18V22.5C29 23.8807 27.8807 25 26.5 25H25.2L26 27.5L23.1 25H21C19.6193 25 18.5 23.8807 18.5 22.5V18C18.5 16.6193 19.6193 15.5 21 15.5Z"
        fill="#FBBF24"
      />

      {/* Primary Cream Speech Bubble */}
      <path
        d="M9.5 9.5H20.5C21.8807 9.5 23 10.6193 23 12V18.5C23 19.8807 21.8807 21 20.5 21H14.2L10.8 24V21H9.5C8.11929 21 7 19.8807 7 18.5V12C7 10.6193 8.11929 9.5 9.5 9.5Z"
        fill="#FAF8F5"
      />

      {/* 4-Point AI / Cultural Sparkle */}
      <path
        d="M15 11.8L15.85 14.35L18.4 15.2L15.85 16.05L15 18.6L14.15 16.05L11.6 15.2L14.15 14.35L15 11.8Z"
        fill="#8B1E1E"
      />
    </svg>
  );
}
