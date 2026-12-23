import { Link } from "react-router-dom";

const BackendUnavailablePage = ({
  reason,
}: {
  reason: "checking" | "missing" | "unavailable";
}) => {
  const title =
    reason === "checking"
      ? "Checking backend availability…"
      : reason === "missing"
        ? "Backend is not configured"
        : "Backend is unavailable";

  const detail =
    reason === "checking"
      ? "The site is loaded. Waiting to see whether the configured Supabase project can be reached."
      : reason === "missing"
        ? "This deployment is missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY. The dashboard, sign-in, and overlays cannot talk to a backend until those public values are set. No fallback project or key is built in."
        : "The configured Supabase project did not answer. The dashboard, sign-in, and overlays stay closed until that backend is reachable again.";

  return (
    <main className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="w-full max-w-lg border border-border rounded-xl bg-card p-6 space-y-4">
        <h1 className="text-2xl font-bold text-foreground">{title}</h1>
        <p className="text-sm text-muted-foreground">{detail}</p>
        <p className="text-sm text-muted-foreground">
          <Link to="/privacy" className="underline">
            Privacy notice
          </Link>
        </p>
      </div>
    </main>
  );
};

export default BackendUnavailablePage;
