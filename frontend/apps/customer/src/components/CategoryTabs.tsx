import { useEffect, useRef, useState } from "react";
import { cn } from "@qr/ui";

export interface CategoryTab {
  id: string;
  name: string;
}

/** Sticky row of category names. Tapping one scrolls to that section; the active one follows the scroll. */
export function CategoryTabs({ tabs }: { tabs: CategoryTab[] }) {
  const [active, setActive] = useState(tabs[0]?.id ?? "");
  const row = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined" || tabs.length === 0) return;
    const visible = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const id = entry.target.id.replace("cat-", "");
          if (entry.isIntersecting) visible.add(id);
          else visible.delete(id);
        }
        const first = tabs.find((t) => visible.has(t.id));
        if (first) setActive(first.id);
      },
      { rootMargin: "-150px 0px -60% 0px" },
    );
    for (const tab of tabs) {
      const section = document.getElementById(`cat-${tab.id}`);
      if (section) observer.observe(section);
    }
    return () => observer.disconnect();
  }, [tabs]);

  useEffect(() => {
    row.current?.querySelector<HTMLElement>('[aria-current="true"]')?.scrollIntoView?.({ inline: "center", block: "nearest" });
  }, [active]);

  if (tabs.length === 0) return null;

  return (
    <nav aria-label="Menu categories" className="no-scrollbar -mx-4 overflow-x-auto px-4">
      <ul ref={row} className="flex gap-2 pb-2">
        {tabs.map((tab) => {
          const current = tab.id === active;
          return (
            <li key={tab.id} className="shrink-0">
              <button
                type="button"
                aria-current={current ? "true" : undefined}
                onClick={() => {
                  setActive(tab.id);
                  document.getElementById(`cat-${tab.id}`)?.scrollIntoView?.({ behavior: "smooth", block: "start" });
                }}
                className={cn(
                  "min-h-10 whitespace-nowrap rounded-full px-4 text-sm font-semibold ring-1 ring-inset transition duration-150",
                  current ? "bg-brand-gradient text-white ring-transparent shadow-sm" : "bg-white text-stone-700 ring-stone-200 hover:bg-stone-50",
                )}
              >
                {tab.name}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
