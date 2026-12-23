import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1.5 sm:gap-2", className)}>
      <span className="grid size-7 shrink-0 place-items-center rounded-xl bg-brand-gradient shadow-glow sm:size-8">
        <svg viewBox="0 0 64 64" className="size-4 sm:size-5" aria-hidden="true">
          <path d="M18 17h28v7L28 40h18v7H18v-7l18-16H18z" className="fill-on-brand" />
        </svg>
      </span>
      <span className="whitespace-nowrap font-display text-base font-bold tracking-tight sm:text-lg">
        Zed Store
      </span>
    </span>
  );
}
