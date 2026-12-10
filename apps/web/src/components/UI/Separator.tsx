import { cn } from "@/lib/cn";

export interface SeparatorProps {
  orientation?: "horizontal" | "vertical";
  variant?: "solid" | "dotted";
  className?: string;
}

export function Separator({
  orientation = "horizontal",
  variant = "solid",
  className,
}: SeparatorProps) {
  const isHorizontal = orientation === "horizontal";

  return (
    <div
      role="separator"
      aria-orientation={orientation}
      className={cn(
        "shrink-0",
        isHorizontal ? "w-full border-t" : "h-full border-l",
        variant === "dotted"
          ? "border-dotted border-border-strong"
          : "border-solid border-border-subtle",
        className,
      )}
    />
  );
}
