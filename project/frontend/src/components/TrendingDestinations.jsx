import { motion } from "framer-motion";

const destinations = [
  {
    name: "Tokyo",
    country: "Japan",
    cost: "$1,420 avg trip",
    image: "https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=1200&q=80",
    className: "lg:col-span-2 lg:row-span-2 min-h-[28rem]",
  },
  {
    name: "Bali",
    country: "Indonesia",
    cost: "$890 avg trip",
    image: "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1200&q=80",
    className: "min-h-[14rem]",
  },
  {
    name: "Switzerland",
    country: "Swiss Alps",
    cost: "$1,860 avg trip",
    image: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1200&q=80",
    className: "min-h-[14rem]",
  },
  {
    name: "New York",
    country: "United States",
    cost: "$1,100 avg trip",
    image: "https://images.unsplash.com/photo-1496442226666-8d4d0e62d17a?auto=format&fit=crop&w=1200&q=80",
    className: "md:col-span-2 min-h-[16rem]",
  },
];

function DestinationTile({ destination, className = "" }) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      whileHover={{ y: -4 }}
      className={`group relative overflow-hidden rounded-[2rem] border border-white/10 bg-white/5 shadow-2xl shadow-black/20 backdrop-blur-xl ${className}`}
    >
      <img
        src={destination.image}
        alt={destination.name}
        className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/55 to-black/15" />
      <div className="relative flex h-full flex-col justify-end p-6">
        <div className="mb-3 inline-flex w-fit rounded-full border border-cyan-300/20 bg-cyan-400/10 px-3 py-1 text-xs text-cyan-200">
          {destination.country}
        </div>
        <h3 className="text-2xl font-semibold text-white">{destination.name}</h3>
        <p className="mt-2 max-w-md text-sm text-slate-300">{destination.cost}</p>
        <button
          type="button"
          className="mt-5 w-fit rounded-2xl bg-gradient-to-r from-blue-500 to-cyan-400 px-5 py-2.5 text-sm font-semibold text-white"
        >
          Explore
        </button>
      </div>
    </motion.article>
  );
}

function TrendingDestinations() {
  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-12 md:px-8 lg:px-12">
      <motion.h2
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.4 }}
        className="text-3xl font-semibold text-white md:text-4xl"
      >
        Trending Right Now 🔥
      </motion.h2>

      <div className="mt-8 grid gap-5 lg:grid-cols-4 lg:grid-rows-2">
        {destinations.slice(0, 3).map((destination) => (
          <DestinationTile key={destination.name} destination={destination} className={destination.className} />
        ))}
      </div>

      <div className="mt-5">
        <DestinationTile destination={destinations[3]} className={destinations[3].className} />
      </div>
    </section>
  );
}

export default TrendingDestinations;