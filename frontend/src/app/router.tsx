import { createBrowserRouter, createHashRouter } from "react-router-dom";

import { ErrorPage } from "@/app/ErrorPage";
import { AppLayout } from "@/app/layout/AppLayout";
import { UnsavedGuard } from "@/app/UnsavedGuard";
import { ApplicationDetailPage } from "@/features/applications/ApplicationDetailPage";
import { ApplicationsPage } from "@/features/applications/ApplicationsPage";
import { NewApplicationPage } from "@/features/applications/NewApplicationPage";
import { ApplyPage } from "@/features/apply/ApplyPage";
import { DashboardPage } from "@/features/dashboard/DashboardPage";
import { ImportPage } from "@/features/imports/ImportPage";
import { FindJobsPage } from "@/features/jobs/FindJobsPage";
import { ProfilePage } from "@/features/profile/ProfilePage";
import { SettingsPage } from "@/features/settings/SettingsPage";
import { CalendarPage } from "@/features/tracking/CalendarPage";

// The desktop app has no web server to send deep links back to index.html, so it uses #/ URLs.
const createRouter = import.meta.env.VITE_DESKTOP === "1" ? createHashRouter : createBrowserRouter;

export const router = createRouter([
  {
    element: (
      <>
        <UnsavedGuard />
        <AppLayout />
      </>
    ),
    errorElement: <ErrorPage />,
    children: [
      { path: "/", element: <DashboardPage /> },
      { path: "/jobs", element: <FindJobsPage /> },
      { path: "/applications", element: <ApplicationsPage /> },
      { path: "/applications/:id/apply", element: <ApplyPage /> },
      { path: "/applications/new", element: <NewApplicationPage /> },
      { path: "/applications/:id", element: <ApplicationDetailPage /> },
      { path: "/calendar", element: <CalendarPage /> },
      { path: "/import", element: <ImportPage /> },
      { path: "/profile", element: <ProfilePage /> },
      { path: "/settings", element: <SettingsPage /> },
    ],
  },
]);
