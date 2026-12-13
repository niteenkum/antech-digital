"use client";

import { useState, useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowUpRight, Globe2 } from "lucide-react";
import { ProjectItem } from "@/data/antech";

export function ProjectMockupPreview({
  project,
  onExpand,
}: {
  project: ProjectItem;
  onExpand?: (project: ProjectItem) => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const frameRef = useRef<HTMLDivElement | null>(null);

  const { scrollYProgress } = useScroll({
    target: frameRef,
    offset: ["start end", "end start"],
  });

  // Subtle vertical inner image parallax while scrolling past each card
  const imgY = useTransform(scrollYProgress, [0, 1], ["-3.5%", "3.5%"]);

  return (
    <div
      ref={frameRef}
      className="relative overflow-hidden rounded-2xl border border-[#e8e8ed] bg-white shadow-2xs"
    >
      {!imgFailed ? (
        <button
          type="button"
          onClick={() => onExpand?.(project)}
          className="relative block aspect-[16/10] w-full overflow-hidden bg-[#f5f5f7] text-left cursor-pointer focus-visible:outline-none"
        >
          <motion.img
            src={project.imageSrc}
            alt={`${project.title} (${project.domain}) live screenshot`}
            loading="lazy"
            onError={() => setImgFailed(true)}
            style={{ y: imgY, scale: 1.07 }}
            className="h-full w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.11] will-change-transform"
          />
        </button>
      ) : (
        <a
          href={project.liveUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="aspect-[16/10] w-full bg-[#f5f5f7] flex flex-col items-center justify-center p-6 text-center cursor-pointer hover:bg-[#f5f5f7] transition-colors"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white border border-[#e8e8ed] text-[#0071e3] shadow-2xs">
            <Globe2 className="w-5 h-5" aria-hidden="true" />
          </span>
          <span className="mt-3 text-sm font-semibold text-[#1d1d1f]">
            {project.domain}
          </span>
          <span className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[#0071e3]">
            Open Live Website <ArrowUpRight className="w-3.5 h-3.5" />
          </span>
        </a>
      )}
    </div>
  );
}
