import Link from "next/link";
import { BrandMark } from "@/components/BrandMark";

/** The night bar above the paper sheet on /check and shared pages: the brand mark, linking home. */
export function SheetBar({ name, homeLabel }: { name: string; homeLabel: string }) {
  return (
    <header className="sheet__bar">
      <Link className="wordmark" href="/" aria-label={homeLabel}>
        <BrandMark className="wordmark__mark" />
        <span>{name}</span>
      </Link>
    </header>
  );
}
