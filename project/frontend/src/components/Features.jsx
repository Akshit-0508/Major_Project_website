import { motion } from "framer-motion";

const features = [
  {
    title: "AI Itinerary Planning",
    description: "Get optimized day-by-day routes based on your vibe, budget, and pace.",
    icon: "AI",
  },
  {
    title: "Real-time Updates",
    description: "Stay adaptive with live weather, transit and availability aware adjustments.",
    icon: "RT",
  },
  {
    title: "Local Experience Insights",
    description: "Unlock curated hidden gems, authentic food spots and local moments.",
    icon: "LX",
  },
];

function Features() {
  return (
    <section className="mx-auto w-full max-w-7xl px-6 py-20 md:px-12">
      <motion.h2
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.4 }}
        className="text-3xl font-semibold text-white md:text-4xl"
      >
        Why travelers love Nomad.ai
      </motion.h2>
      <div className="mt-10 grid gap-6 md:grid-cols-3">
        {features.map((feature, index) => (
          <motion.div
            key={feature.title}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, delay: index * 0.08 }}
            whileHover={{ scale: 1.02 }}
            className="rounded-3xl border border-white/15 bg-white/10 p-6 shadow-xl shadow-black/30 backdrop-blur-lg"
          >
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-cyan-400 text-sm font-semibold text-white">
              {feature.icon}
            </div>
            <h3 className="mt-5 text-xl font-semibold text-white">{feature.title}</h3>
            <p className="mt-3 text-sm text-slate-300">{feature.description}</p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

export default Features;
