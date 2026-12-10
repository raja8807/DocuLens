import { Separator } from "@/components/UI";

export interface AuthHeaderProps {
  title: string;
  description: string;
}

export function AuthHeader({ title, description }: AuthHeaderProps) {
  return (
    <header>
      <h1 className="type-page-title">{title}</h1>
      <p className="type-helper mt-1.5">{description}</p>
      <Separator variant="dotted" className="my-5" />
    </header>
  );
}
