import { motion } from "framer-motion";

const offers = [
  {
    title: "Up to 40% off on International Flights",
    discount: "40% OFF",
    valid: "Valid until 30 Apr",
    gradient: "from-blue-600 via-cyan-500 to-emerald-400",
  },
  {
    title: "Last minute hotel deals",
    discount: "24H DEAL",
    valid: "Book before midnight",
    gradient: "from-fuchsia-600 via-rose-500 to-orange-400",
  },
  {
    title: "Weekend getaway packages",
    discount: "SAVE 25%",
    valid: "Travel this weekend",
    gradient: "from-indigo-600 via-blue-500 to-cyan-400",
  },
];

function OffersBanner() {
  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-12 md:px-8 lg:px-12">
      <div className="flex items-end justify-between gap-4">
        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          className="text-3xl font-semibold text-white md:text-4xl"
        >
          Offers & Deals
        </motion.h2>
      </div>

      <div className="mt-8 flex gap-5 overflow-x-auto pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {offers.map((offer, index) => (
          <motion.article
            key={offer.title}
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.45, delay: index * 0.08 }}
            className={`min-w-[290px] rounded-[2rem] border border-white/10 bg-gradient-to-br ${offer.gradient} p-6 shadow-2xl shadow-black/20`}
          >
            <div className="inline-flex rounded-full bg-black/25 px-3 py-1 text-xs font-semibold tracking-wide text-white">
              {offer.discount}
            </div>
            <h3 className="mt-5 max-w-sm text-2xl font-semibold text-white">{offer.title}</h3>
            <p className="mt-3 text-sm text-white/80">{offer.valid}</p>
            <button
              type="button"
              className="mt-6 rounded-2xl bg-[#020617]/70 px-5 py-2.5 text-sm font-semibold text-white backdrop-blur-md transition hover:bg-[#020617]/85"
            >
              Grab Deal
            </button>
          </motion.article>
        ))}
      </div>
    </section>
  );
}

export default OffersBanner;