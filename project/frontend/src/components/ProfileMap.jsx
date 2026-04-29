import L from "leaflet";
import { animate, motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { MapContainer, Marker, Popup, TileLayer, Tooltip, ZoomControl, useMap } from "react-leaflet";

function haversineDistanceKm(a, b) {
  const toRad = (value) => (value * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const value =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.sin(dLon / 2) * Math.sin(dLon / 2) * Math.cos(lat1) * Math.cos(lat2);
  const arc = 2 * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value));
  return earthRadiusKm * arc;
}

function resolveContinent(lat, lon) {
  if (lat > 35 && lon > -10 && lon < 60) return "Europe";
  if (lat > 5 && lon >= 60 && lon < 180) return "Asia";
  if (lat < -10 && lon > 110 && lon < 180) return "Oceania";
  if (lat > -35 && lat < 35 && lon > -20 && lon < 55) return "Africa";
  if (lat > 5 && lon < -30) return "North America";
  if (lat <= 5 && lon < -30) return "South America";
  return "Other";
}

function CountUpNumber({ value }) {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    const controls = animate(0, value, {
      duration: 0.9,
      ease: "easeOut",
      onUpdate: (latest) => setDisplayValue(Math.round(latest)),
    });

    return () => controls.stop();
  }, [value]);

  return <span>{displayValue}</span>;
}

function AutoFitMap({ locations }) {
  const map = useMap();

  useEffect(() => {
    if (!locations.length) {
      map.setView([20, 0], 2, { animate: true });
      return;
    }

    if (locations.length === 1) {
      map.setView([locations[0].lat, locations[0].lon], 6, { animate: true });
      return;
    }

    const bounds = L.latLngBounds(locations.map((location) => [location.lat, location.lon]));

    let maxDistance = 0;
    for (let i = 0; i < locations.length; i += 1) {
      for (let j = i + 1; j < locations.length; j += 1) {
        maxDistance = Math.max(maxDistance, haversineDistanceKm(locations[i], locations[j]));
      }
    }

    if (maxDistance <= 1000) {
      map.fitBounds(bounds, { padding: [60, 60], maxZoom: 6 });
      return;
    }

    map.fitBounds(bounds, { padding: [60, 60] });
  }, [locations, map]);

  return null;
}

function createPinIcon() {
  return L.divIcon({
    className: "profile-pin-wrapper",
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    html: `
      <div class="profile-pin pin-drop">
        <span class="profile-pin-pulse"></span>
        <span class="profile-pin-core">✈️</span>
      </div>
    `,
  });
}

function ProfileMap({ locations, onLocationsChange }) {
  const [city, setCity] = useState("");
  const [country, setCountry] = useState("");
  const [dateVisited, setDateVisited] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const countriesCount = useMemo(() => {
    const countries = new Set(locations.map((location) => location.country));
    return countries.size;
  }, [locations]);

  const continentsCount = useMemo(() => {
    const continents = new Set(
      locations.map((location) => resolveContinent(Number(location.lat), Number(location.lon)))
    );
    return continents.size;
  }, [locations]);

  const addLocation = async (event) => {
    event.preventDefault();
    if (!city.trim() || !country.trim() || loading) {
      return;
    }

    setLoading(true);
    setError("");

    try {
      const query = encodeURIComponent(`${city}, ${country}`);
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${query}&format=json&limit=1`
      );

      const data = await response.json();
      const topResult = Array.isArray(data) && data.length ? data[0] : null;
      if (!topResult) {
        throw new Error("Location not found. Try a nearby major city.");
      }

      const newLocation = {
        id:
          typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
            ? crypto.randomUUID()
            : `${Date.now()}`,
        city: city.trim(),
        country: country.trim(),
        lat: Number(topResult.lat),
        lon: Number(topResult.lon),
        date_visited: dateVisited || null,
        notes: notes.trim() || "",
      };

      onLocationsChange([...locations, newLocation]);
      setCity("");
      setCountry("");
      setDateVisited("");
      setNotes("");
    } catch (geocodeError) {
      setError(geocodeError.message || "Could not geocode this location.");
    } finally {
      setLoading(false);
    }
  };

  const pinIcon = useMemo(() => createPinIcon(), []);

  return (
    <div
      className="relative h-full w-full overflow-hidden rounded-2xl lg:rounded-r-none lg:rounded-l-2xl"
      style={{ isolation: "isolate", zIndex: 0 }}
    >
      <MapContainer
        center={[20, 0]}
        zoom={2}
        minZoom={2}
        zoomControl={false}
        scrollWheelZoom
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; CartoDB'
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        />

        <ZoomControl position="bottomright" />
        <AutoFitMap locations={locations} />

        {locations.map((location) => (
          <Marker key={location.id} position={[location.lat, location.lon]} icon={pinIcon}>
            <Tooltip direction="top" offset={[0, -16]} opacity={1}>
              <div className="w-44">
                <p className="text-sm font-semibold text-slate-900">{location.city}</p>
                <p className="text-xs text-slate-700">{location.country}</p>
                {location.date_visited ? (
                  <p className="mt-1 text-xs text-slate-600">Visited: {location.date_visited}</p>
                ) : null}
                {location.photo ? (
                  <img
                    src={location.photo}
                    alt={location.city}
                    className="mt-2 h-16 w-full rounded object-cover"
                  />
                ) : null}
              </div>
            </Tooltip>

            <Popup>
              <div className="w-56">
                <h4 className="text-base font-semibold text-slate-900">{location.city}</h4>
                <p className="text-sm text-slate-700">{location.country}</p>
                <p className="mt-2 text-xs text-slate-600">
                  {location.date_visited ? `Visited: ${location.date_visited}` : "Visit date not set"}
                </p>
                {location.notes ? <p className="mt-2 text-xs text-slate-700">{location.notes}</p> : null}
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>

      <div
        className="pointer-events-none absolute inset-0 z-[350]"
        style={{ boxShadow: "inset 0 0 80px rgba(2,6,23,0.8)" }}
      />

      <motion.div
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55 }}
        className="pointer-events-none absolute left-4 right-4 top-4 z-[400] rounded-full border border-white/10 bg-[#020617]/65 px-4 py-2 backdrop-blur-xl"
      >
        <p className="text-center text-xs font-medium tracking-wide text-slate-200 md:text-sm">
          🗺️ <CountUpNumber value={locations.length} /> Places | 🌍 <CountUpNumber value={countriesCount} />
          Countries | ✈️ <CountUpNumber value={continentsCount} /> Continents
        </p>
      </motion.div>

      <motion.form
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, delay: 0.08 }}
        onSubmit={addLocation}
        className="absolute bottom-4 left-4 z-[400] w-[min(460px,calc(100%-2rem))] rounded-2xl border border-white/15 bg-slate-950/75 p-4 backdrop-blur-xl"
      >
        <p className="mb-3 text-xs text-slate-300">
          {locations.length} places visited • {countriesCount} countries
        </p>
        <div className="grid gap-2 md:grid-cols-2">
          <input
            value={city}
            onChange={(event) => setCity(event.target.value)}
            placeholder="City name"
            className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white outline-none focus:border-cyan-400/60"
          />
          <input
            value={country}
            onChange={(event) => setCountry(event.target.value)}
            placeholder="Country"
            className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white outline-none focus:border-cyan-400/60"
          />
        </div>
        <div className="mt-2 grid gap-2 md:grid-cols-2">
          <input
            type="month"
            value={dateVisited}
            onChange={(event) => setDateVisited(event.target.value)}
            className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white outline-none focus:border-cyan-400/60"
          />
          <input
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            placeholder="Trip notes (optional)"
            className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white outline-none focus:border-cyan-400/60"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="mt-3 w-full rounded-xl bg-gradient-to-r from-blue-500 to-cyan-400 px-4 py-2.5 text-sm font-semibold text-white transition hover:scale-[1.01] disabled:opacity-60"
        >
          {loading ? "Dropping pin..." : "Drop Pin"}
        </button>
        {error ? <p className="mt-2 text-xs text-rose-300">{error}</p> : null}
      </motion.form>

      <style>{`
        .profile-pin {
          position: relative;
          width: 34px;
          height: 34px;
          display: grid;
          place-items: center;
          filter: drop-shadow(0 0 12px rgba(34, 211, 238, 0.6));
        }

        .profile-pin-pulse {
          position: absolute;
          inset: 0;
          border-radius: 9999px;
          border: 2px solid rgba(34, 211, 238, 0.7);
          animation: profile-pin-pulse 1.8s ease-out infinite;
        }

        .profile-pin-core {
          width: 22px;
          height: 22px;
          border-radius: 9999px;
          display: grid;
          place-items: center;
          font-size: 11px;
          background: linear-gradient(135deg, rgb(34, 211, 238), rgb(59, 130, 246));
          box-shadow: 0 0 12px rgba(34, 211, 238, 0.6);
        }

        .pin-drop {
          animation: pin-drop 0.6s cubic-bezier(0.34, 1.56, 0.64, 1);
          transform-origin: center;
        }

        @keyframes profile-pin-pulse {
          0% {
            transform: scale(1);
            opacity: 1;
          }
          100% {
            transform: scale(1.5);
            opacity: 0;
          }
        }

        @keyframes pin-drop {
          0% {
            transform: translateY(-12px) scale(0.85);
            opacity: 0;
          }
          100% {
            transform: translateY(0) scale(1);
            opacity: 1;
          }
        }

        .leaflet-control-zoom {
          border: 1px solid rgba(255, 255, 255, 0.14) !important;
          background: rgba(2, 6, 23, 0.7) !important;
          border-radius: 12px !important;
          overflow: hidden;
          box-shadow: 0 10px 24px rgba(2, 6, 23, 0.35) !important;
        }

        .leaflet-control-zoom a {
          color: #e2e8f0 !important;
          background: transparent !important;
          border-bottom: 1px solid rgba(255, 255, 255, 0.08) !important;
        }

        .leaflet-control-zoom a:last-child {
          border-bottom: 0 !important;
        }
      `}</style>
    </div>
  );
}

export default ProfileMap;
