import { lazy, Suspense, useEffect, useState } from "react";
import Site from "./components/Site.jsx";

const Admin = lazy(() => import("./components/Admin.jsx"));

// Tiny path router: /admin → admin panel, everything else → public site.
export default function App() {
  const [path, setPath] = useState(window.location.pathname);
  useEffect(() => {
    const on = () => setPath(window.location.pathname);
    window.addEventListener("popstate", on);
    return () => window.removeEventListener("popstate", on);
  }, []);
  if (path.startsWith("/admin")) {
    return (
      <Suspense fallback={<main><p className="hint">Loading…</p></main>}>
        <Admin />
      </Suspense>
    );
  }
  return <Site path={path} />;
}
