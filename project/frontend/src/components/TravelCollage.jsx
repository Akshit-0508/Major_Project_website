import { useMemo } from "react";

const categories = [
  "forest",
  "sunset",
  "city",
  "field",
  "night",
  "flower",
  "architecture",
  "mountain",
  "bokeh",
  "hand",
  "street",
  "sea",
];

const heightOptions = [180, 220, 260, 300, 340, 380];

const transportIcons = ["✈️", "📍", "🚌", "🚂"];

const destinationLabels = [
  "Paris: Arrival",
  "London: Day 2",
  "Tokyo: Night Walk",
  "Bali: Sunrise",
  "New York: Central Park",
  "Santorini: Cliffside",
  "Kyoto: Temple Trail",
  "Dubai: Downtown",
  "Rome: Colosseum",
  "Maldives: Overwater",
];

function TravelCollage({ isDark }) {
  const resolvedDark = typeof isDark === "boolean" ? isDark : true;
  const images = useMemo(() => {
    return Array.from({ length: 24 }, (_, index) => {
      const category = categories[index % categories.length];
      const height = heightOptions[(index * 7) % heightOptions.length];

      return {
        id: `img-${index}`,
        url: `https://picsum.photos/seed/travel-${category}-${index}/700/1000`,
        alt: category,
        height,
      };
    });
  }, []);

  const columns = useMemo(() => {
    const first = [];
    const second = [];
    const third = [];

    images.forEach((image, index) => {
      if (index % 3 === 0) first.push(image);
      if (index % 3 === 1) second.push(image);
      if (index % 3 === 2) third.push(image);
    });

    return [first, second, third].map((column) => [...column, ...column]);
  }, [images]);

  return (
    <div
      className="relative h-full w-full overflow-hidden p-4 md:p-6"
      style={{
        background: resolvedDark
          ? "radial-gradient(ellipse at center, rgba(120, 60, 20, 0.3) 0%, #1a1008 70%)"
          : "radial-gradient(ellipse at center, rgba(214, 174, 115, 0.18) 0%, #f5f0e8 72%)",
      }}
    >
      <div
        className={`pointer-events-none absolute inset-0 z-20 ${
          resolvedDark ? "bg-gradient-to-b from-black via-transparent to-black" : "bg-gradient-to-b from-white/30 via-transparent to-white/20"
        }`}
      />
      <div
        className={`pointer-events-none absolute inset-y-0 left-0 z-20 w-10 ${
          resolvedDark ? "bg-gradient-to-r from-black/60 to-transparent" : "bg-gradient-to-r from-[#f5f0e8] to-transparent"
        }`}
      />
      <div
        className={`pointer-events-none absolute inset-y-0 right-0 z-20 w-10 ${
          resolvedDark ? "bg-gradient-to-l from-black/60 to-transparent" : "bg-gradient-to-l from-[#f5f0e8] to-transparent"
        }`}
      />

      <div className="pointer-events-none absolute right-4 top-4 z-30 text-right">
        <p className={`font-display text-sm font-semibold ${resolvedDark ? "text-amber-400" : "text-amber-700"}`}>Nomad.ai</p>
        <p className={`text-xs ${resolvedDark ? "text-amber-600/70" : "text-amber-700/70"}`}>your AI travel companion</p>
      </div>

      <div className="relative z-10 flex h-full gap-4 md:gap-6">
        <FilmColumn images={columns[0]} className="animate-film-down" isDark={resolvedDark} />
        <FilmColumn images={columns[1]} className="animate-film-up" isDark={resolvedDark} />
        <FilmColumn images={columns[2]} className="animate-film-down" isDark={resolvedDark} />
      </div>

      <style>{`
        .animate-film-down {
          animation: film-scroll-down 78s linear infinite;
          will-change: transform;
        }

        .animate-film-up {
          animation: film-scroll-up 82s linear infinite;
          will-change: transform;
        }

        @keyframes film-scroll-down {
          from { transform: translateY(-50%); }
          to { transform: translateY(0%); }
        }

        @keyframes film-scroll-up {
          from { transform: translateY(0%); }
          to { transform: translateY(-50%); }
        }
      `}</style>
    </div>
  );
}

function FilmColumn({ images, className, isDark }) {
  const resolvedDark = typeof isDark === "boolean" ? isDark : true;

  return (
    <div className="h-full flex-1 overflow-hidden rounded-[2.5rem]">
      <div className={`flex flex-col gap-3 md:gap-4 ${className}`}>
        {images.map((image, index) => (
          <div
            key={`${image.id}-${index}`}
            className={`group relative flex-shrink-0 overflow-hidden rounded-xl shadow-lg transition-transform duration-500 hover:scale-[1.03] ${
              resolvedDark ? "border border-amber-900/30 shadow-black/50" : "border border-amber-200/60 shadow-amber-900/10"
            }`}
            style={{ height: `${image.height}px` }}
          >
            <img
              src={image.url}
              alt={image.alt}
              loading="lazy"
              className={`h-full w-full object-cover ${resolvedDark ? "" : "brightness-[1.1] saturate-[1.2]"}`}
              style={resolvedDark ? undefined : { filter: "brightness(1.15) saturate(1.3) contrast(1.05)" }}
            />
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background: resolvedDark
                  ? "linear-gradient(to top, rgba(0,0,0,0.75) 0%, rgba(20,10,5,0.2) 50%, transparent 100%)"
                  : "linear-gradient(to top, rgba(255,255,255,0.15) 0%, rgba(245,240,232,0.05) 50%, transparent 100%)",
              }}
            />
            <div
              className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full border text-xs"
              style={{
                backgroundColor: resolvedDark ? "rgba(120, 60, 20, 0.85)" : "rgba(254, 243, 199, 0.8)",
                borderColor: resolvedDark ? "rgba(180, 120, 60, 0.5)" : "rgba(251, 191, 36, 0.45)",
                color: resolvedDark ? undefined : "#b45309",
              }}
            >
              {transportIcons[index % 4]}
            </div>
            <div
              className={`pointer-events-none absolute bottom-0 left-0 right-0 px-3 pb-2 pt-8 ${
                resolvedDark ? "bg-gradient-to-t from-black/80 to-transparent" : "bg-gradient-to-t from-white/70 to-transparent"
              }`}
            >
              <p className={`text-xs font-medium tracking-wide ${resolvedDark ? "text-amber-100/90" : "text-slate-800"}`}>
                {destinationLabels[index % 10]}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default TravelCollage;
