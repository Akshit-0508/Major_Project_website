import { motion } from "framer-motion";

function DestinationCard({ destination, index, className = "" }) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: 0.55, delay: index * 0.08 }}
      whileHover={{ y: -6, scale: 1.01 }}
      className={`group overflow-hidden rounded-3xl border border-white/15 bg-white/5 shadow-xl shadow-black/20 backdrop-blur-md ${className}`}
    >
      <div className="relative h-52 overflow-hidden">
        <img
          src={destination.image}
          alt={destination.name}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
        <h3 className="absolute bottom-3 left-4 text-xl font-semibold text-white">{destination.name}</h3>
      </div>
      <p className="p-4 text-sm text-slate-300">{destination.description}</p>
    </motion.article>
  );
}

export default DestinationCard;
