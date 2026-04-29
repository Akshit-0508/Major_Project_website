function Footer() {
  return (
    <footer className="border-t border-white/10 bg-[#020617]">
      <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-14 md:px-8 lg:grid-cols-4 lg:px-12">
        <div>
          <div className="font-display text-3xl font-semibold text-white">Nomad.ai</div>
          <p className="mt-4 max-w-sm text-sm leading-7 text-slate-400">
            Personalized travel planning with AI-crafted itineraries, curated stays, and inspiration for every kind of journey.
          </p>
          <div className="mt-6 flex gap-3 text-sm text-white">
            {[
              { label: "X", name: "Twitter" },
              { label: "IG", name: "Instagram" },
              { label: "in", name: "LinkedIn" },
            ].map((social) => (
              <a
                key={social.name}
                href="#"
                aria-label={social.name}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/5 transition hover:border-cyan-300/30 hover:bg-white/10"
              >
                {social.label}
              </a>
            ))}
          </div>
        </div>

        <div>
          <h3 className="text-sm font-semibold uppercase tracking-[0.3em] text-cyan-200">Company</h3>
          <div className="mt-5 space-y-3 text-sm text-slate-400">
            {['About', 'Careers', 'Blog', 'Press'].map((link) => (
              <a key={link} href="#" className="block transition hover:text-cyan-300">
                {link}
              </a>
            ))}
          </div>
        </div>

        <div>
          <h3 className="text-sm font-semibold uppercase tracking-[0.3em] text-cyan-200">Support</h3>
          <div className="mt-5 space-y-3 text-sm text-slate-400">
            {['Help Center', 'Contact', 'Privacy Policy', 'Terms'].map((link) => (
              <a key={link} href="#" className="block transition hover:text-cyan-300">
                {link}
              </a>
            ))}
          </div>
        </div>

        <div>
          <h3 className="text-sm font-semibold uppercase tracking-[0.3em] text-cyan-200">Get the app</h3>
          <div className="mt-5 space-y-3">
            {['App Store', 'Play Store'].map((store) => (
              <button
                key={store}
                type="button"
                className="flex w-full items-center justify-between rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-left text-sm text-slate-200 transition hover:bg-white/10"
              >
                <span>{store}</span>
                <span>↗</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="border-t border-white/10 px-4 py-4 text-center text-xs text-slate-500 md:px-8">
        © 2026 Nomad.ai. All rights reserved.
      </div>
    </footer>
  );
}

export default Footer;
