import { COMPANY, PROJECTS, REMOTE_HUBS } from "@/data/antech";

export function Footer() {
  return (
    <footer className="bg-[#ffffff] border-t border-[#e8e8ed] pt-14 pb-10">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid sm:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-[#e8e8ed]">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-3">
            <a href="#top" className="inline-flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg btn-iris text-white text-xs font-bold">
                A
              </span>
              <span className="text-base font-bold tracking-tight text-[#1d1d1f]">
                Antech<span className="text-[#0071e3]">.</span>
              </span>
            </a>
            <p className="text-xs sm:text-[13px] text-[#6e6e73] max-w-xs leading-relaxed">
              100% remote-first engineering studio delivering Web Apps, Mobile
              Apps, AI Automations &amp; WordPress platforms at{" "}
              <span className="font-semibold text-[#1d1d1f]">
                {COMPANY.domain}
              </span>
              .
            </p>
          </div>

          {/* Live Portfolio Column */}
          <div className="lg:col-span-3 space-y-2.5">
            <div className="text-xs font-bold text-[#1d1d1f]">
              Shipped Projects
            </div>
            <ul className="grid grid-cols-1 gap-1.5 text-xs text-[#6e6e73]">
              {PROJECTS.slice(0, 6).map((p) => (
                <li key={p.id}>
                  <a
                    href={p.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#0071e3] transition-colors"
                  >
                    {p.title} ({p.domain})
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Services Column */}
          <div className="lg:col-span-2 space-y-2.5">
            <div className="text-xs font-bold text-[#1d1d1f]">Services</div>
            <ul className="space-y-2 text-xs text-[#6e6e73]">
              <li>
                <a href="#services" className="hover:text-[#0071e3] transition-colors">
                  Web Development
                </a>
              </li>
              <li>
                <a href="#services" className="hover:text-[#0071e3] transition-colors">
                  App Development
                </a>
              </li>
              <li>
                <a href="#services" className="hover:text-[#0071e3] transition-colors">
                  AI Automation
                </a>
              </li>
              <li>
                <a href="#services" className="hover:text-[#0071e3] transition-colors">
                  WordPress Dev
                </a>
              </li>
            </ul>
          </div>

          {/* Active Client Cities Column */}
          <div className="lg:col-span-3 space-y-2.5">
            <div className="text-xs font-bold text-[#1d1d1f]">
              Remote Client Hubs
            </div>
            <div className="flex flex-wrap gap-1.5">
              {REMOTE_HUBS.map((hub) => (
                <span
                  key={hub.city}
                  className="rounded-full bg-white border border-[#e8e8ed] px-2.5 py-1 text-[11px] font-medium text-[#424245]"
                >
                  {hub.city}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#86868b]">
          <span>© 2026 {COMPANY.name}. All rights reserved.</span>
          <span>100% Remote Company • {COMPANY.domain}</span>
        </div>
      </div>
    </footer>
  );
}
