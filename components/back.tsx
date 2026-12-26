import Link from "next/link";

export function Back() {
  return (
    <Link href="/" className="back">
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 4 6 10l6 6" />
      </svg>
      This week
    </Link>
  );
}
