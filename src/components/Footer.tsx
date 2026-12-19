import { COMPANY, PROJECTS, REMOTE_HUBS } from "@/data/antech";
import { Logo } from "./Navbar";

const SERVICES = ["Web Development", "App Development", "AI Automation", "WordPress Development"];

export function Footer() {
  return (
    <footer className="relative overflow-hidden border-t border-white/10 bg-ink text-white">
      <div className="mx-auto max-w-6xl px-4 pt-20 sm:px-6">
        <div className="grid gap-12 pb-16 sm:grid-cols-2 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-4">
            <Logo dark tagline />
            <p className="max-w-xs text-sm leading-relaxed text-white/50">A remote engineering studio building web apps, mobile apps, AI automations and WordPress sites.</p>
            <a href={`mailto:${COMPANY.email}`} className="text-sm font-medium text-lime hover:underline">{COMPANY.email}</a>
          </div>
          <div className="lg:col-span-3">
            <h3 className="font-mono text-[11px] uppercase tracking-[0.2em] text-white/40">Live work</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {PROJECTS.slice(0, 6).map((p) => (
                <li key={p.id}><a href={p.liveUrl} target="_blank" rel="noopener noreferrer" className="text-white/65 transition-colors hover:text-white">{p.title}</a></li>
              ))}
            </ul>
          </div>
          <div className="lg:col-span-2">
            <h3 className="font-mono text-[11px] uppercase tracking-[0.2em] text-white/40">Services</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {SERVICES.map((s) => (
                <li key={s}><a href="#services" className="text-white/65 transition-colors hover:text-white">{s}</a></li>
              ))}
            </ul>
          </div>
          <div className="lg:col-span-3">
            <h3 className="font-mono text-[11px] uppercase tracking-[0.2em] text-white/40">Hubs</h3>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {REMOTE_HUBS.map((h) => (
                <span key={h.city} className="rounded-full bg-white/5 px-3 py-1 text-xs text-white/65 ring-1 ring-white/10">{h.city}</span>
              ))}
            </div>
          </div>
        </div>
        <div className="flex flex-col items-center justify-between gap-3 border-t border-white/10 py-6 text-xs text-white/40 sm:flex-row">
          <span>© 2026 {COMPANY.name}. All rights reserved.</span>
          <div className="flex items-center gap-4">
            <span>100% Remote · {COMPANY.domain}</span>
            <a href="/client" className="text-white/60 transition-colors hover:text-white">
              Client Portal
            </a>
            <a href="/admin" className="text-white/60 transition-colors hover:text-white">
              Admin
            </a>
          </div>
        </div>
      </div>

      <div aria-hidden="true" className="pointer-events-none select-none overflow-hidden">
        <div className="text-gradient -mb-[0.2em] text-center text-[25vw] font-semibold leading-none tracking-[-0.07em] opacity-80">antech</div>
      </div>
    </footer>
  );
}
