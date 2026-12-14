"use client";

import { useState, useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowUpRight, Globe2, Maximize2 } from "lucide-react";
import { ProjectItem } from "@/data/antech";

export function ProjectMockupPreview({ project, onExpand }: { project: ProjectItem; onExpand?: (p: ProjectItem) => void }) {
  const [imgFailed, setImgFailed] = useState(false);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({ target: frameRef, offset: ["start end", "end start"] });
  const imgY = useTransform(scrollYProgress, [0, 1], ["-4%", "4%"]);

  return (
    <div ref={frameRef} className="relative overflow-hidden rounded-2xl bg-ink ring-1 ring-ink/10">
      <div className="flex items-center gap-1.5 border-b border-white/10 px-3.5 py-2.5">
        <span className="h-2 w-2 rounded-full bg-white/20 transition-colors group-hover:bg-[#ff5f57]" />
        <span className="h-2 w-2 rounded-full bg-white/20 transition-colors delay-75 group-hover:bg-[#febc2e]" />
        <span className="h-2 w-2 rounded-full bg-white/20 transition-colors delay-150 group-hover:bg-[#28c840]" />
        <span className="ml-3 truncate rounded-md bg-white/10 px-2.5 py-0.5 font-mono text-[10.5px] text-white/50">{project.domain}</span>
      </div>

      {!imgFailed ? (
        <button
          type="button"
          onClick={() => onExpand?.(project)}
          aria-label={`Preview ${project.title}`}
          className="relative block aspect-16/10 w-full overflow-hidden bg-black text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand"
        >
          <motion.img
            src={project.imageSrc}
            alt={`${project.title} (${project.domain}) live screenshot`}
            loading="lazy"
            onError={() => setImgFailed(true)}
            style={{ y: imgY, scale: 1.1 }}
            className="h-full w-full object-cover object-top will-change-transform"
          />
          <span className="pointer-events-none absolute left-1/2 top-1/2 flex h-20 w-20 -translate-x-1/2 -translate-y-1/2 scale-50 items-center justify-center rounded-full bg-lime text-ink opacity-0 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-100 group-hover:opacity-100">
            <span className="flex flex-col items-center text-[10px] font-bold uppercase tracking-wider">
              <Maximize2 className="mb-0.5 h-4 w-4" aria-hidden="true" />
              Preview
            </span>
          </span>
        </button>
      ) : (
        <a href={project.liveUrl} target="_blank" rel="noopener noreferrer" className="flex aspect-16/10 w-full flex-col items-center justify-center p-6 text-center">
          <Globe2 className="h-6 w-6 text-lime" aria-hidden="true" />
          <span className="mt-3 text-sm font-medium text-white">{project.domain}</span>
          <span className="mt-1 inline-flex items-center gap-1 text-xs text-lime">
            Open live website <ArrowUpRight className="h-3.5 w-3.5" />
          </span>
        </a>
      )}
    </div>
  );
}
