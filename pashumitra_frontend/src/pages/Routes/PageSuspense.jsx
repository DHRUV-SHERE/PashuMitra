import { Suspense } from "react";
import { Outlet } from "react-router-dom";

// Keeps the layout (navbar/sidebar) mounted while a lazy page chunk loads.
const PageSuspense = () => (
  <Suspense
    fallback={
      <div className="flex items-center justify-center py-24" role="status" aria-label="Loading">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-teal-600" />
      </div>
    }
  >
    <Outlet />
  </Suspense>
);

export default PageSuspense;
