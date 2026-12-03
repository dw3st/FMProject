import { Component, type ErrorInfo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { GAME_VERSION } from "@/Domain/saveVersion";

/**
 * Catches a render crash of a page (12.53.3): before, one throw unmounted the whole React root and the page went black,
 * with no bars and nothing to report. Now it shows what broke, offers a reload and posts the error to the server log.
 */
interface State {
  error: Error | null;
}

export class PageErrorBoundary extends Component<{ children: ReactNode }, State> {
  override state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    try {
      void fetch("/api/client-error", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: String(error?.message ?? error),
          stack: String(error?.stack ?? "").slice(0, 3000),
          component: String(info?.componentStack ?? "").slice(0, 2000),
          page: location.pathname,
          version: GAME_VERSION,
        }),
        keepalive: true,
      }).catch(() => {});
    } catch {
      /* the report never matters more than the page */
    }
  }

  override render() {
    if (this.state.error) return <CrashScreen message={String(this.state.error.message ?? this.state.error)} />;
    return this.props.children;
  }
}

function CrashScreen({ message }: { message: string }) {
  const { t } = useTranslation();
  return (
    <div className="min-h-[60vh] bg-background text-foreground flex items-center justify-center p-6">
      <div className="max-w-xl flex flex-col gap-4">
        <h1 className="font-display font-black uppercase tracking-tight text-3xl leading-none">
          {t("pageCrash.title")}
        </h1>
        <p className="text-sm text-muted-foreground">{t("pageCrash.body")}</p>
        <p className="text-sm font-sans break-words border border-border rounded-md p-3">{message}</p>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => location.reload()}
            className="bg-primary text-primary-foreground font-semibold rounded h-10 px-5"
          >
            {t("pageCrash.reload")}
          </button>
          <a href="/start" className="h-10 px-5 inline-flex items-center text-sm text-muted-foreground hover:text-foreground">
            {t("pageCrash.home")}
          </a>
        </div>
      </div>
    </div>
  );
}
