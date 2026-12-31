import PrivacyNoticeLink from "@/components/PrivacyNoticeLink";
import Logo from "@/components/Logo";
const socials=[{label:"Instagram",icon:"camera_alt",href:"https://www.instagram.com/digiriseindia/"}];

export default function Footer() {
  return (
    <footer className="premium-footer pt-[60px] pb-10 relative">
      <div className="nexto-wrap">
        <div className="nexto-dashed mb-12" />

        <div
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr] gap-8 pb-11"
        >
          <div>
            <Logo />
            <p className="text-[13.5px] text-[#646464] leading-[1.6] max-w-[300px] mt-[18px]">
              Digital marketing, creative media and technology for businesses.
            </p>
          </div>

          {[
{title:"DigiRise",links:[{label:"About",href:"#about"},{label:"Services",href:"#solutions"},{label:"Process",href:"#process"},{label:"Markets",href:"#markets"},{label:"Pricing",href:"/pricing/"}]},
{title:"Resources",links:[{label:"Work",href:"#showcase"},{label:"Blog",href:"/blog/"},{label:"Tools",href:"/tools/"},{label:"Partners",href:"/growth-partner-program/"}]},
{title:"Contact",links:[{label:"digiriseindia@gmail.com",href:"mailto:digiriseindia@gmail.com"},{label:"Instagram",href:"https://www.instagram.com/digiriseindia/"},{label:"Security contact",href:"/.well-known/security.txt"}]}
].map((col) => (
            <div key={col.title}>
              <h2 className="text-[12px] font-semibold text-[#0f0f0f] uppercase tracking-[0.1em] mb-[14px]">
                {col.title}
              </h2>
              {col.links.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className="block text-[13.5px] text-[#1a1a1a] opacity-65 py-[5px] hover:opacity-100 transition-opacity"
                >
                  {link.label}
                </a>
              ))}
            </div>
          ))}
        </div>

        <PrivacyNoticeLink className="premium-text-link mb-4"/><div className="nexto-dashed" />

        <div className="flex items-center justify-between pt-6 text-[12.5px] premium-footer-copyright gap-4 flex-wrap">
          <span>© 2026 DigiRise India</span>
          <div className="flex gap-2">
            {socials.map((s) => (
              <a
                key={s.label}
                href={s.href}
                aria-label={s.label}
                className="premium-social-icon nexto-icon w-[34px] h-[34px] rounded-full bg-white border border-black/6 inline-flex items-center justify-center text-[18px] text-[#111] transition-all hover:-translate-y-[2px] hover:shadow-[0_6px_18px_rgba(0,0,0,0.08)]"
              >
                {s.icon}
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
