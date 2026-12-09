"use client";

import { useEffect, useState } from "react";

export function Toc({ items }: { items: { id: string; text: string }[] }) {
  const [active, setActive] = useState(items[0]?.id);

  useEffect(() => {
    // A section becomes current as soon as its heading comes into view (above the bottom 15% of the screen),
    // not only when it reaches the top. At the bottom of the page the last section is current.
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight * 0.85;
      let current = items[0]?.id;
      for (const item of items) {
        const el = document.getElementById(item.id);
        if (el && el.getBoundingClientRect().top <= line) current = item.id;
      }
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      if (atBottom && items.length) current = items[items.length - 1].id;
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [items]);

  return (
    <nav aria-label="Case study sections">
      <p className="mb-3 text-xs tracking-widest text-muted uppercase">Contents</p>
      <ol className="space-y-0.5">
        {items.map((item, i) => (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              aria-current={active === item.id ? "true" : undefined}
              className={`flex gap-3 rounded-md px-2 py-1.5 text-sm leading-snug transition-colors ${
                active === item.id
                  ? "bg-surface text-foreground"
                  : "text-muted hover:text-foreground"
              }`}
            >
              <span className={`font-mono text-xs leading-5 ${active === item.id ? "text-foreground" : ""}`}>
                {String(i + 1).padStart(2, "0")}
              </span>
              {item.text}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
