import { useEffect, useState } from "react";
import Site from "./components/Site.jsx";
import Admin from "./components/Admin.jsx";

// Tiny path router: /admin → admin panel, everything else → public site.
export default function App() {
  const [path, setPath] = useState(window.location.pathname);
  useEffect(() => {
    const on = () => setPath(window.location.pathname);
    window.addEventListener("popstate", on);
    return () => window.removeEventListener("popstate", on);
  }, []);
  return path.startsWith("/admin") ? <Admin /> : <Site path={path} />;
}
