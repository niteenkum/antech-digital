"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence, useScroll, useSpring, useTransform } from "framer-motion";
import { MapPin, ArrowUpRight, X, Lock } from "lucide-react";
import { PROJECTS, ProjectCategory, ProjectItem } from "@/data/antech";
import { db, isFirebaseConfigured } from "@/lib/firebase";
import { collection, getDocs, orderBy, query } from "firebase/firestore";
import { ProjectMockupPreview } from "./ProjectMockupPreview";
import { SectionHeader, SpotlightCard } from "./ui";

type FilterValue = "all" | ProjectCategory;

const FILTERS: { value: FilterValue; label: string }[] = [
  { value: "all", label: "All" },
  { value: "saas", label: "SaaS & portals" },
  { value: "platform", label: "Websites & platforms" },
];

function ProjectCard({ project, index, onExpand }: { project: ProjectItem; index: number; onExpand: (p: ProjectItem) => void }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 1", "start 0.55"] });
  const y = useSpring(useTransform(scrollYProgress, [0, 1], [index % 2 ? 110 : 70, 0]), { stiffness: 160, damping: 26 });
  const rotateX = useSpring(useTransform(scrollYProgress, [0, 1], [14, 0]), { stiffness: 160, damping: 26 });
  const opacity = useTransform(scrollYProgress, [0, 0.7], [0.15, 1]);

  return (
    <motion.div
      ref={ref}
      layout
      exit={{ opacity: 0, scale: 0.94, filter: "blur(8px)" }}
      style={{ y, rotateX, opacity, transformPerspective: 1400 }}
      className={`will-change-transform ${index % 2 === 1 ? "md:mt-24" : ""}`}
    >
      <SpotlightCard className="group rounded-[28px] p-3 sm:p-4">
        <div className="relative z-10">
          <ProjectMockupPreview project={project} onExpand={onExpand} />
          <div className="px-2 pb-2 pt-5 sm:px-3">
            <div className="flex items-center justify-between gap-3 text-[12px]">
              <span className="inline-flex items-center gap-2 font-mono uppercase tracking-[0.14em] text-muted">
                <span className="text-brand">{String(PROJECTS.indexOf(project) + 1).padStart(2, "0")}</span>
                {project.industry}
              </span>
              <span className="inline-flex items-center gap-1 text-muted">
                <MapPin className="h-3 w-3 text-brand" aria-hidden="true" />
                {project.city}
              </span>
            </div>
            <div className="mt-3 flex items-start justify-between gap-4">
              <h3 className="text-2xl font-semibold tracking-[-0.03em] text-foreground sm:text-[28px]">{project.title}</h3>
              <a
                href={project.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Visit ${project.title} live`}
                className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-ink/15 text-foreground transition-all duration-300 hover:border-transparent hover:bg-brand hover:text-white group-hover:rotate-45"
              >
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
            <p className="mt-2 line-clamp-3 text-[15px] leading-relaxed text-muted">{project.summary}</p>
            <div className="mt-5 flex flex-wrap gap-1.5">
              <span className="rounded-full bg-ink px-3 py-1 text-[11px] font-medium text-lime">{project.categoryLabel}</span>
              {project.techStack.slice(0, 3).map((t) => (
                <span key={t} className="rounded-full bg-subtle px-3 py-1 text-[11px] text-muted ring-1 ring-line">
                  {t}
                </span>
              ))}
            </div>
          </div>
        </div>
      </SpotlightCard>
    </motion.div>
  );
}

export function PortfolioSection() {
  const [filter, setFilter] = useState<FilterValue>("all");
  const [projects, setProjects] = useState<ProjectItem[]>(PROJECTS);
  const [selected, setSelected] = useState<ProjectItem | null>(null);
  const filtered = filter === "all" ? projects : projects.filter((p) => p.category === filter);

  useEffect(() => {
    if (!isFirebaseConfigured || !db) return;
    let active = true;
    getDocs(query(collection(db, "projects"), orderBy("order", "asc")))
      .then((snap) => {
        if (!active || snap.empty) return;
        const rows: ProjectItem[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            title: String(data.title ?? ""),
            domain: String(data.domain ?? ""),
            liveUrl: String(data.liveUrl ?? ""),
            category: data.category === "platform" ? "platform" : "saas",
            categoryLabel: String(data.categoryLabel ?? "Web Platform"),
            city: String(data.city ?? ""),
            region: String(data.region ?? ""),
            industry: String(data.industry ?? ""),
            summary: String(data.summary ?? ""),
            techStack: Array.isArray(data.techStack)
              ? data.techStack.map(String)
              : [],
            imageSrc: String(data.imageSrc ?? ""),
            captured: true,
            featured: Boolean(data.featured),
          };
        });
        setProjects(rows);
      })
      .catch(() => {
        // Fallback silently to static PROJECTS if Firestore rules/config not ready
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSelected(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected]);

  return (
    <section id="work" className="relative bg-subtle py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <SectionHeader label="Selected work" title="Real products. Really live." intro="No concept shots. Every project below is in production right now, so click through and try them yourself." />
          <div role="tablist" aria-label="Filter projects" className="inline-flex w-fit flex-wrap rounded-full border border-line bg-white p-1.5">
            {FILTERS.map((tab) => {
              const active = filter === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(tab.value)}
                  className={`relative rounded-full px-4 py-2 text-[14px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${active ? "text-white" : "text-muted hover:text-foreground"}`}
                >
                  {active && <motion.span layoutId="portfolioPill" transition={{ type: "spring", stiffness: 400, damping: 34 }} className="absolute inset-0 rounded-full bg-ink" />}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <motion.div layout className="mt-16 grid items-start gap-6 md:grid-cols-2 md:gap-8">
          <AnimatePresence mode="popLayout">
            {filtered.map((project, idx) => (
              <ProjectCard key={project.id} project={project} index={idx} onExpand={setSelected} />
            ))}
          </AnimatePresence>
        </motion.div>
      </div>

      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelected(null)}
            role="dialog"
            aria-modal="true"
            aria-label={`${selected.title} preview`}
            className="fixed inset-0 z-[80] flex items-center justify-center bg-ink/70 p-4 backdrop-blur-md sm:p-8"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 30, filter: "blur(10px)" }}
              animate={{ opacity: 1, scale: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, scale: 0.95, y: 20, filter: "blur(10px)" }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-5xl overflow-hidden rounded-3xl bg-white shadow-2xl"
            >
              <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
                <span className="inline-flex items-center gap-1.5 truncate text-[13px] text-muted">
                  <Lock className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                  {selected.liveUrl}
                </span>
                <button type="button" onClick={() => setSelected(null)} aria-label="Close preview" className="rounded-full p-1.5 text-muted hover:bg-subtle hover:text-foreground">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="max-h-[62vh] overflow-y-auto bg-subtle">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={selected.imageSrc} alt={selected.title} className="w-full" />
              </div>
              <div className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center sm:p-6">
                <div>
                  <h3 className="text-lg font-semibold text-foreground">{selected.title}</h3>
                  <p className="mt-1 max-w-xl text-sm text-muted">{selected.summary}</p>
                </div>
                <a href={selected.liveUrl} target="_blank" rel="noopener noreferrer" className="btn-shine inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-brand px-5 py-3 text-sm font-semibold text-white">
                  Open live website
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
