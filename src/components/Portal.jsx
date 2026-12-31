import { useEffect, useRef } from "react";

// Two panels part as you scroll. --p runs from 0 (closed) to 1 (open) and reverses on the way up.
export default function Portal() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      const travel = el.offsetHeight - window.innerHeight;
      const p = still.matches || travel <= 0 ? 1 : Math.min(Math.max(-el.getBoundingClientRect().top / travel, 0), 1);
      el.style.setProperty("--p", p.toFixed(4));
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => { window.removeEventListener("scroll", update); window.removeEventListener("resize", update); };
  }, []);
  return (
    <div className="portal" ref={ref}>
      <div className="portal-stage">
        <span className="portal-sun" />
        <img className="portal-figure" src="/figure.webp" alt="Illustration of Keshav Vaishnav" />
        <span className="portal-panel left" />
        <span className="portal-panel right" />
        <p className="portal-name" aria-hidden="true"><span>Keshav</span> <span>Vaishnav</span></p>
        <div className="portal-hello">
          <p className="hello-big">Hi, I’m Keshav <span aria-hidden="true">👋</span></p>
          <p className="hello-sub">Full Stack AI Engineer. Welcome to my portfolio.</p>
          <span className="hello-hint">Scroll to open ↓</span>
        </div>
      </div>
    </div>
  );
}
