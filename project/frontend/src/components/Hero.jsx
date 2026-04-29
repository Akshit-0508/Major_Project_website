import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";

const images = [
  "https://images.unsplash.com/photo-1469474968028-56623f02e42e?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&w=1200&q=80",
];

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function Hero({ userName }) {
  const [activeImage, setActiveImage] = useState(0);
  const displayName = userName || "Traveler";
  const greeting = useMemo(() => `${getGreeting()}, ${displayName} 👋`, [displayName]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setActiveImage((current) => (current + 1) % images.length);
    }, 6500);

    return () => window.clearInterval(interval);
  }, []);

  return (
    <section className="relative min-h-screen overflow-hidden pt-28 md:pt-32">
      <div className="absolute inset-0">
        <AnimatePresence mode="wait">
          <motion.img
            key={activeImage}
            src={images[activeImage]}
            alt="Travel inspiration"
            initial={{ opacity: 0, scale: 1.05 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.9, ease: "easeOut" }}
            className="h-full w-full object-cover"
          />
        </AnimatePresence>
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(2,6,23,0.35)_0%,rgba(2,6,23,0.7)_52%,rgba(2,6,23,0.92)_100%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(34,211,238,0.18),transparent_30%),radial-gradient(circle_at_80%_15%,rgba(59,130,246,0.18),transparent_28%)]" />
      </div>

      <div className="relative mx-auto flex w-full max-w-7xl flex-col items-center px-4 pb-16 pt-8 text-center md:px-8 lg:px-12">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: "easeOut" }}
          className="w-full max-w-5xl"
        >
          <span className="inline-flex items-center rounded-full border border-cyan-300/20 bg-cyan-400/10 px-4 py-1 text-sm text-cyan-200 backdrop-blur-md">
            AI-powered itineraries tailored just for you
          </span>
          <h1 className="mt-5 text-4xl font-semibold leading-tight text-white md:text-6xl">{greeting}</h1>
          <p className="mt-4 text-lg text-slate-300 md:text-xl">Where are you off to next?</p>
          <p className="mt-3 text-sm text-slate-400 md:text-base">AI-powered itineraries tailored just for you</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 26 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.1, ease: "easeOut" }}
          className="mt-10 w-full max-w-5xl rounded-[2rem] border border-white/10 bg-[#020617]/70 p-4 shadow-2xl shadow-black/35 backdrop-blur-xl md:p-5"
        >
          <div className="grid gap-3 md:grid-cols-[1.2fr_1fr_0.8fr_auto]">
            <input
              type="text"
              placeholder="Destination"
              className="rounded-2xl border border-white/10 bg-[#020617] px-4 py-4 text-sm text-white placeholder:text-slate-400 outline-none focus:border-cyan-400"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="date"
                className="rounded-2xl border border-white/10 bg-[#020617] px-4 py-4 text-sm text-slate-200 outline-none focus:border-cyan-400"
              />
              <input
                type="date"
                className="rounded-2xl border border-white/10 bg-[#020617] px-4 py-4 text-sm text-slate-200 outline-none focus:border-cyan-400"
              />
            </div>
            <select className="rounded-2xl border border-white/10 bg-[#020617] px-4 py-4 text-sm text-slate-200 outline-none focus:border-cyan-400">
              <option>2 Travellers</option>
              <option>1 Traveller</option>
              <option>3 Travellers</option>
              <option>4+ Travellers</option>
            </select>
            <button
              type="button"
              className="rounded-2xl bg-gradient-to-r from-blue-500 to-cyan-400 px-6 py-4 text-sm font-semibold text-white transition hover:scale-[1.01]"
            >
              Plan My Trip
            </button>
          </div>
        </motion.div>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          {[
            "✈️ Flights",
            "🏨 Hotels",
            "🗺️ Itineraries",
            "🎯 Experiences",
          ].map((badge) => (
            <button
              key={badge}
              type="button"
              className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-200 backdrop-blur-md transition hover:border-cyan-300/30 hover:bg-white/10"
            >
              {badge}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

export default Hero;
