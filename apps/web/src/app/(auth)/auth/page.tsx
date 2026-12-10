import type { AuthMode } from "@/components/auth/types";
import { AuthScreen } from "@/components/screens/AuthScreen";

const validModes: ReadonlySet<string> = new Set<AuthMode>([
  "login",
  "signup",
  "forgot-password",
  "reset-password",
]);

export default async function AuthPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string }>;
}) {
  const params = await searchParams;
  const initialMode: AuthMode =
    params.mode && validModes.has(params.mode)
      ? (params.mode as AuthMode)
      : "login";

  return <AuthScreen initialMode={initialMode} />;
}
