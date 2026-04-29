import { motion } from "framer-motion";
import { useRef } from "react";
import DestinationCard from "./DestinationCard";

const destinations = [
  {
    name: "Santorini",
    description: "Blue-domed escapes, sunset dinners, and dramatic caldera views.",
    image: "https://images.unsplash.com/photo-1570077188670-e3a8d69ac5ff?auto=format&fit=crop&w=1200&q=80",
  },
  {
    name: "Kyoto",
    description: "Ancient temples, elegant gardens, and modern omotenashi.",
    image: "https://images.unsplash.com/photo-1545569341-9eb8b30979d9?auto=format&fit=crop&w=1200&q=80",
  },
  {
    name: "Bali",
    description: "Wellness villas, rice terraces, and slow sunrise rituals.",
    image: "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1200&q=80",
  },
  {
    name: "Reykjavik",
    description: "Volcanic landscapes, geothermal calm, and polar-night adventure.",
    image: "https://images.unsplash.com/photo-1476610182048-b716b8518aae?auto=format&fit=crop&w=1200&q=80",
  },
  {
    name: "Maldives",
    description: "Overwater quiet, reef snorkeling, and private island serenity.",
    image: "https://images.unsplash.com/photo-1514282401047-d79a71a590e8?auto=format&fit=crop&w=1200&q=80",
  },
  {
    name: "Paris",
    description: "Haute cuisine, riverside walks, and iconic boulevards.",
    image: "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=1200&q=80",
  },
];

function PersonalizedSection({ userName }) {
  const railRef = useRef(null);
  const displayName = userName || "Traveler";

  const scrollRail = (distance) => {
    railRef.current?.scrollBy({ left: distance, behavior: "smooth" });
  };

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-12 md:px-8 lg:px-12">
      <div className="flex items-end justify-between gap-4">
        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          className="text-3xl font-semibold text-white md:text-4xl"
        >
          Picked for you, {displayName}
        </motion.h2>

        <div className="hidden gap-2 md:flex">
          <button
            type="button"
            onClick={() => scrollRail(-360)}
            className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-white transition hover:bg-white/10"
          >
            ←
          </button>
          <button
            type="button"
            onClick={() => scrollRail(360)}
            className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-white transition hover:bg-white/10"
          >
            →
          </button>
        </div>
      </div>

      <div
        ref={railRef}
        className="mt-8 flex gap-5 overflow-x-auto pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {destinations.map((destination, index) => (
          <DestinationCard
            key={destination.name}
            destination={destination}
            index={index}
            className="min-w-[280px] w-[280px] shrink-0 snap-start"
          />
        ))}
      </div>
    </section>
  );
}

export default PersonalizedSection;