// Shown when a page crashes or doesn't exist, with a way back.
import { isRouteErrorResponse, useRouteError } from "react-router-dom";

import { Button } from "@/components/ui/button";

export function ErrorPage() {
  const error = useRouteError();
  const missing = isRouteErrorResponse(error) && error.status === 404;
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <img src="/favicon.svg" alt="" className="size-14 rounded-2xl" />
      <h1 className="text-2xl font-bold tracking-tight">
        {missing ? "This page doesn't exist" : "Something went wrong on this page"}
      </h1>
      <p className="text-muted-foreground max-w-md text-sm">
        {missing
          ? "The link may be old."
          : "Your saved jobs are safe. Try again, or go back to the dashboard."}
      </p>
      <div className="flex gap-2">
        {!missing && <Button onClick={() => window.location.reload()}>Try again</Button>}
        {/* A full load, not a router link, so a crashed page starts clean. */}
        <Button
          variant={missing ? "default" : "outline"}
          onClick={() => {
            if (import.meta.env.VITE_DESKTOP === "1") {
              window.location.hash = "#/";
              window.location.reload();
            } else window.location.assign("/");
          }}
        >
          Go to the dashboard
        </Button>
      </div>
      {!missing && error instanceof Error && (
        <details className="text-muted-foreground max-w-xl text-xs">
          <summary className="cursor-pointer">Details for reporting it</summary>
          <p className="mt-2 font-mono break-words">{error.message}</p>
        </details>
      )}
    </main>
  );
}
