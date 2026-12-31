import { useEffect, useRef } from "react";

// Two panels part as you scroll. --p runs from 0 (closed) to 1 (open) and reverses on the way up.
export default function Portal() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let cur = 0;
    let raf = 0;
    let last = performance.now();

    const getGoal = () => {
      const travel = el.offsetHeight - window.innerHeight;
      if (still.matches || travel <= 0) return 1;
      return Math.min(Math.max(-el.getBoundingClientRect().top / travel, 0), 1);
    };

    cur = getGoal();
    el.style.setProperty("--p", cur.toFixed(4));

    const tick = (now) => {
      const dt = Math.min(now - last, 64);
      last = now;
      const goal = getGoal();
      if (still.matches) {
        cur = goal;
      } else {
        cur += (goal - cur) * (1 - Math.exp(-dt / 95));
        if (Math.abs(goal - cur) < 0.0005) cur = goal;
      }
      el.style.setProperty("--p", cur.toFixed(4));
      if (Math.abs(goal - cur) > 0.0005) {
        raf = requestAnimationFrame(tick);
      } else {
        raf = 0;
      }
    };

    const wake = () => {
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };

    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("resize", wake);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", wake);
      window.removeEventListener("resize", wake);
    };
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
          <p className="hello-eyebrow">Full Stack · AI Engineer · Product Builder</p>
          <h1 className="hello-big">Hi, I’m Keshav <span className="hello-wave" aria-hidden="true">👋</span></h1>
          <p className="hello-sub">I turn messy business problems into working products.</p>
          <span className="hello-hint">Scroll to open ↓</span>
        </div>
      </div>
    </div>
  );
}
