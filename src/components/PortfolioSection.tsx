"use client";

import { useState, useRef, MouseEvent } from "react";
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useSpring,
  useMotionTemplate,
  useScroll,
  useTransform,
} from "framer-motion";
import {
  MapPin,
  Layers,
  Globe2,
  LayoutGrid,
  ArrowUpRight,
  X,
  Lock,
  ExternalLink,
} from "lucide-react";
import { PROJECTS, ProjectCategory, ProjectItem } from "@/data/antech";
import { ProjectMockupPreview } from "./ProjectMockupPreview";

type FilterValue = "all" | ProjectCategory;

const FILTERS: {
  value: FilterValue;
  label: string;
  count: number;
  icon: typeof LayoutGrid;
}[] = [
  { value: "all", label: "All Projects", count: PROJECTS.length, icon: LayoutGrid },
  {
    value: "saas",
    label: "SaaS & Portals",
    count: PROJECTS.filter((p) => p.category === "saas").length,
    icon: Layers,
  },
  {
    value: "platform",
    label: "Web Platforms",
    count: PROJECTS.filter((p) => p.category === "platform").length,
    icon: Globe2,
  },
];

function ScrollParallaxProjectCard({
  project,
  index,
  onExpand,
}: {
  project: ProjectItem;
  index: number;
  onExpand: (project: ProjectItem) => void;
}) {
  const cardRef = useRef<HTMLElement | null>(null);

  // Continuous Scroll-Driven 3D Scale & Unfold per card!
  const { scrollYProgress } = useScroll({
    target: cardRef,
    offset: ["start 0.96", "start 0.52"],
  });

  const scrollScale = useTransform(scrollYProgress, [0, 1], [0.89, 1]);
  const scrollOpacity = useTransform(scrollYProgress, [0, 1], [0.35, 1]);
  const scrollY = useTransform(
    scrollYProgress,
    [0, 1],
    [index % 2 === 1 ? 75 : 48, 0]
  );
  const scrollRotateX = useTransform(scrollYProgress, [0, 1], [11, 0]);

  const smoothScale = useSpring(scrollScale, { stiffness: 180, damping: 26 });
  const smoothY = useSpring(scrollY, { stiffness: 180, damping: 26 });
  const smoothRotateX = useSpring(scrollRotateX, { stiffness: 180, damping: 26 });

  // Pointer-tracked hover 3D tilt + spotlight
  const hoverRotateX = useMotionValue(0);
  const hoverRotateY = useMotionValue(0);
  const mouseX = useMotionValue(180);
  const mouseY = useMotionValue(140);

  const springHoverY = useSpring(hoverRotateY, { stiffness: 260, damping: 24 });
  const spotlight = useMotionTemplate`radial-gradient(340px circle at ${mouseX}px ${mouseY}px, rgba(0,113,227, 0.11), transparent 80%)`;

  function handleMouseMove(e: MouseEvent<HTMLElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    mouseX.set(x);
    mouseY.set(y);

    const pctX = (x / rect.width - 0.5) * 2;
    const pctY = (y / rect.height - 0.5) * 2;
    hoverRotateX.set(-pctY * 3.5);
    hoverRotateY.set(pctX * 3.5);
  }

  function handleMouseLeave() {
    hoverRotateX.set(0);
    hoverRotateY.set(0);
  }

  return (
    <motion.article
      ref={cardRef}
      layout
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        scale: smoothScale,
        opacity: scrollOpacity,
        y: smoothY,
        rotateX: smoothRotateX,
        rotateY: springHoverY,
        transformPerspective: 1200,
      }}
      className={`group relative rounded-[28px] bg-white border border-[#e8e8ed] p-4 sm:p-5 shadow-[0_16px_40px_-18px_rgba(0,0,0,0.08)] hover:shadow-[0_28px_58px_-16px_rgba(0,113,227,0.18)] hover:border-[#0071e3]/40 transition-shadow duration-300 flex flex-col justify-between overflow-hidden will-change-transform ${
        index % 2 === 1 ? "md:mt-10" : ""
      }`}
    >
      <motion.div
        aria-hidden="true"
        style={{ background: spotlight }}
        className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
      />

      <div className="relative z-10">
        <ProjectMockupPreview project={project} onExpand={onExpand} />

        {/* Category + City Row */}
        <div className="mt-4 flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center rounded-full px-3 py-0.5 text-[11px] font-semibold ${
              project.category === "saas"
                ? "bg-[#f5f5f7] text-[#1d1d1f] border border-[#e8e8ed]"
                : "bg-[#1d1d1f] text-white"
            }`}
          >
            {project.categoryLabel}
          </span>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#6e6e73]">
            <MapPin className="w-3 h-3 text-[#0071e3]" aria-hidden="true" />
            {project.city}
          </span>
        </div>

        {/* Title & Domain */}
        <div className="mt-3 flex items-baseline justify-between gap-2">
          <h3 className="text-base sm:text-[18px] font-bold text-[#1d1d1f] tracking-tight group-hover:text-[#0071e3] transition-colors">
            {project.title}
          </h3>
          <span className="text-xs font-medium text-[#86868b]">
            {project.domain}
          </span>
        </div>

        <p className="mt-1.5 text-xs sm:text-[13px] text-[#6e6e73] leading-relaxed">
          {project.summary}
        </p>
      </div>

      {/* Bottom Tech Stack + Live Link */}
      <div className="relative z-10 mt-5 pt-4 border-t border-[#f0f0f2] flex items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {project.techStack.slice(0, 3).map((tech) => (
            <span
              key={tech}
              className="rounded-full bg-[#f5f5f7] px-2.5 py-0.5 text-[10px] font-semibold text-[#424245]"
            >
              {tech}
            </span>
          ))}
        </div>

        <a
          href={project.liveUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={`shrink-0 inline-flex items-center gap-1 rounded-full px-4 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
            project.featured
              ? "btn-iris text-white"
              : "border border-[#e8e8ed] bg-[#ffffff] text-[#1d1d1f] hover:border-[#0071e3] hover:text-[#0071e3]"
          }`}
        >
          Visit Live
          <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
        </a>
      </div>
    </motion.article>
  );
}

export function PortfolioSection() {
  const [filter, setFilter] = useState<FilterValue>("all");
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(
    null
  );

  const filteredProjects =
    filter === "all"
      ? PROJECTS
      : PROJECTS.filter((project) => project.category === filter);

  return (
    <section id="work" className="py-20 sm:py-28 bg-[#f5f5f7]/75">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: false, amount: 0.25 }}
          transition={{ duration: 0.5 }}
          className="text-center max-w-2xl mx-auto"
        >
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#0071e3]">
            SHIPPED IN PRODUCTION
          </p>
          <h2 className="mt-2.5 text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#1d1d1f] leading-[1.14]">
            Live Products Engineered
            <br />
            Remotely Across India
          </h2>
          <p className="mt-3 text-sm sm:text-[15px] text-[#6e6e73] leading-relaxed">
            Real production SaaS apps, portals, and websites built for teams across
            Nagpur, Pune, Maharashtra, Jamshedpur, Chandigarh &amp; Mohali.
          </p>

          <div
            role="tablist"
            aria-label="Filter projects"
            className="mt-7 inline-flex flex-wrap items-center justify-center gap-1 rounded-full bg-white border border-[#e8e8ed] p-1.5 shadow-sm"
          >
            {FILTERS.map((tab) => {
              const isSelected = filter === tab.value;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setFilter(tab.value)}
                  className={`relative flex items-center gap-1.5 rounded-full px-4 py-2 text-xs sm:text-[13px] font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071e3] ${
                    isSelected
                      ? "text-white"
                      : "text-[#6e6e73] hover:text-[#1d1d1f]"
                  }`}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="lightPortfolioPill"
                      transition={{ type: "spring", stiffness: 400, damping: 32 }}
                      className="absolute inset-0 rounded-full btn-iris"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-1.5">
                    <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                    {tab.label}
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                        isSelected
                          ? "bg-white/20 text-white"
                          : "bg-[#f5f5f7] text-[#6e6e73]"
                      }`}
                    >
                      {tab.count}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </motion.div>

        {/* Offset Editorial 2-Column Scroll-Parallax Grid */}
        <motion.div layout className="mt-14 grid md:grid-cols-2 gap-7 items-start">
          <AnimatePresence mode="popLayout">
            {filteredProjects.map((project, idx) => (
              <ScrollParallaxProjectCard
                key={project.id}
                project={project}
                index={idx}
                onExpand={setSelectedProject}
              />
            ))}
          </AnimatePresence>
        </motion.div>
      </div>

      {/* Fullscreen Screenshot Lightbox */}
      <AnimatePresence>
        {selectedProject && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedProject(null)}
            className="fixed inset-0 z-[80] bg-[#1d1d1f]/75 backdrop-blur-md p-4 sm:p-8 flex items-center justify-center"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              transition={{ type: "spring", stiffness: 320, damping: 28 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-4xl rounded-[28px] bg-white border border-[#e8e8ed] shadow-2xl overflow-hidden"
            >
              <div className="flex items-center justify-between gap-3 px-5 py-3 bg-[#ffffff] border-b border-[#e8e8ed]">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6e6e73]">
                  <Lock className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
                  {selectedProject.liveUrl}
                </span>

                <button
                  type="button"
                  onClick={() => setSelectedProject(null)}
                  aria-label="Close preview"
                  className="rounded-full p-1.5 bg-white border border-[#e8e8ed] text-[#6e6e73] hover:text-[#1d1d1f] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="relative aspect-[16/10] w-full bg-[#f5f5f7]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={selectedProject.imageSrc}
                  alt={selectedProject.title}
                  className="h-full w-full object-cover object-top"
                />
              </div>

              <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-bold text-[#1d1d1f]">
                      {selectedProject.title}
                    </h3>
                    <span className="rounded-full bg-[#f5f5f7] px-2.5 py-0.5 text-xs font-semibold text-[#0071e3]">
                      {selectedProject.city}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#6e6e73] mt-1 max-w-xl">
                    {selectedProject.summary}
                  </p>
                </div>

                <a
                  href={selectedProject.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-iris btn-shine shrink-0 inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-xs sm:text-sm font-semibold text-white cursor-pointer"
                >
                  Open Live Website
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                </a>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
