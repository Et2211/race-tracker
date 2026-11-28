import { Eyebrow } from "@/components/atoms/eyebrow";

export function TooltipTitle({ children }: { children: React.ReactNode }) {
  return <div style={{ marginBottom: 4 }}><Eyebrow>{children}</Eyebrow></div>;
}
