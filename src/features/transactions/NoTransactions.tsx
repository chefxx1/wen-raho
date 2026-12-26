export function NoTransactions({ text = 'No transactions yet.' }: { text?: string }) {
  return (
    <div className="empty">
      <svg
        width="132"
        height="104"
        viewBox="0 0 132 104"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        <path d="M34 8h64v82l-8-6-8 6-8-6-8 6-8-6-8 6-8-6-8 6z" />
        <path d="M46 26h22M46 40h34M46 54h28M84 26h2M86 40h0M84 54h2M46 68h12M78 68h8" />
        <circle cx="108" cy="74" r="14" fill="var(--bg)" />
        <path d="M108 67v14M112 70c-1-2-8-2.500-8 1s8 2 8 5.500-7 3-8 1" />
        <path d="M12 98h108" />
      </svg>
      <p>{text}</p>
    </div>
  )
}
