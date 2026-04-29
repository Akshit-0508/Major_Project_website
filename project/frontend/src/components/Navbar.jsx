import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { clearAuthStorage, getStoredAuthValue } from "../utils/authStorage";

function decodeJwtPayload(token) {
  if (!token) {
    return null;
  }

  try {
    const payload = token.split(".")[1];
    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
    return JSON.parse(atob(padded));
  } catch {
    return null;
  }
}

function getInitials(name = "") {
  return (
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "N"
  );
}

function UserIconFallback() {
  return (
    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-slate-700 to-slate-900 ring-2 ring-cyan-400/40">
      <svg viewBox="0 0 24 24" className="h-8 w-8 text-cyan-100" fill="currentColor" aria-hidden="true">
        <path d="M12 12a4.5 4.5 0 1 0-4.5-4.5A4.505 4.505 0 0 0 12 12Zm0 2c-4.418 0-8 2.239-8 5v1h16v-1c0-2.761-3.582-5-8-5Z" />
      </svg>
    </div>
  );
}

function Navbar({ userName, userPicture }) {
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [destination, setDestination] = useState("");
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [travellers, setTravellers] = useState("2 Travellers");

  const userEmail = useMemo(
    () => decodeJwtPayload(getStoredAuthValue("access_token"))?.sub || "traveler@nomad.ai",
    []
  );
  const displayName = userName || "Traveler";

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = drawerOpen ? "hidden" : previousOverflow;

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [drawerOpen]);

  const handleLogout = () => {
    clearAuthStorage();
    navigate("/login", { replace: true });
  };

  const menuItems = [
    { label: "Home", icon: "🏠" },
    { label: "My Trips", icon: "✈️" },
    { label: "Saved Places", icon: "❤️" },
    { label: "AI Trip Planner", icon: "🗺️" },
    { label: "Notifications", icon: "🔔" },
    { label: "Settings", icon: "⚙️" },
    { label: "Profile", icon: "👤" },
  ];

  const handleMenuClick = (label) => {
    if (label === "Home") {
      navigate("/home");
      setDrawerOpen(false);
      return;
    }

    if (label === "Profile") {
      navigate("/profile");
      setDrawerOpen(false);
      return;
    }

    setDrawerOpen(false);
  };

  return (
    <>
      <header className="fixed left-0 top-0 z-50 w-full border-b border-white/10 bg-[#020617]/80 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-3 px-4 py-3 lg:px-8 xl:flex-row xl:items-center xl:gap-5">
          <div className="flex items-center justify-between xl:min-w-[180px]">
            <button type="button" onClick={() => navigate("/home")} className="text-left">
              <div className="font-display text-2xl font-semibold tracking-wide text-white">Nomad.ai</div>
              <div className="text-xs uppercase tracking-[0.35em] text-cyan-300/80">Travel smarter</div>
            </button>
            <div className="flex items-center gap-2 xl:hidden">
              <button
                type="button"
                className="rounded-full border border-white/10 bg-white/5 p-2 text-white"
                aria-label="Notifications"
              >
                🔔
              </button>
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="rounded-full border border-white/10 bg-white/5 p-2 text-white"
                aria-label="Open menu"
              >
                ☰
              </button>
            </div>
          </div>

          <form className="flex flex-1 flex-col gap-2 rounded-[1.5rem] border border-white/10 bg-white/5 p-3 xl:flex-row xl:items-center">
            <div className="flex flex-1 flex-col gap-2 md:flex-row">
              <input
                value={destination}
                onChange={(event) => setDestination(event.target.value)}
                placeholder="Where to?"
                className="min-w-0 flex-1 rounded-2xl border border-white/10 bg-[#020617] px-4 py-3 text-sm text-white placeholder:text-slate-400 outline-none focus:border-cyan-400"
              />
              <div className="grid grid-cols-2 gap-2 md:flex md:flex-1">
                <input
                  value={checkIn}
                  onChange={(event) => setCheckIn(event.target.value)}
                  type="date"
                  className="w-full rounded-2xl border border-white/10 bg-[#020617] px-4 py-3 text-sm text-slate-200 outline-none focus:border-cyan-400"
                />
                <input
                  value={checkOut}
                  onChange={(event) => setCheckOut(event.target.value)}
                  type="date"
                  className="w-full rounded-2xl border border-white/10 bg-[#020617] px-4 py-3 text-sm text-slate-200 outline-none focus:border-cyan-400"
                />
              </div>
              <select
                value={travellers}
                onChange={(event) => setTravellers(event.target.value)}
                className="min-w-[150px] rounded-2xl border border-white/10 bg-[#020617] px-4 py-3 text-sm text-slate-200 outline-none focus:border-cyan-400"
              >
                <option>1 Traveller</option>
                <option>2 Travellers</option>
                <option>3 Travellers</option>
                <option>4+ Travellers</option>
              </select>
            </div>

            <button
              type="button"
              className="rounded-2xl bg-gradient-to-r from-blue-500 to-cyan-400 px-5 py-3 text-sm font-semibold text-white transition hover:scale-[1.01]"
            >
              Search
            </button>
          </form>

          <div className="hidden items-center gap-2 xl:flex">
            <button
              type="button"
              className="rounded-full border border-white/10 bg-white/5 p-3 text-white transition hover:bg-white/10"
              aria-label="Notifications"
            >
              🔔
            </button>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="rounded-full border border-white/10 bg-white/5 p-3 text-white transition hover:bg-white/10"
              aria-label="Open menu"
            >
              ☰
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {drawerOpen ? (
          <>
            <motion.button
              type="button"
              aria-label="Close drawer overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawerOpen(false)}
              className="fixed inset-0 z-50 cursor-default bg-black/55 backdrop-blur-[2px]"
            />
            <motion.aside
              initial={{ x: -320 }}
              animate={{ x: 0 }}
              exit={{ x: -320 }}
              transition={{ type: "spring", stiffness: 260, damping: 28 }}
              className="fixed left-0 top-0 z-[60] h-full w-[88vw] max-w-sm border-r border-white/10 bg-[#07111f]/95 p-5 text-white shadow-2xl shadow-black/50 backdrop-blur-xl"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-[0.35em] text-cyan-300/70">Account</p>
                  <h3 className="mt-1 font-display text-2xl text-white">Nomad.ai</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="rounded-full border border-white/10 bg-white/5 p-2 text-white"
                  aria-label="Close drawer"
                >
                  ✕
                </button>
              </div>

              <div className="mt-6 rounded-3xl border border-white/10 bg-white/5 p-4">
                <div className="flex items-center gap-4">
                  {userPicture ? (
                    <img
                      src={userPicture}
                      alt={displayName}
                      className="h-14 w-14 rounded-2xl object-cover ring-2 ring-cyan-400/40"
                    />
                  ) : (
                    <UserIconFallback />
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-lg font-semibold text-white">{displayName}</p>
                    <p className="truncate text-sm text-slate-300">{userEmail}</p>
                  </div>
                </div>
              </div>

              <nav className="mt-6 space-y-2">
                {menuItems.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => handleMenuClick(item.label)}
                    className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-sm text-slate-200 transition hover:bg-white/8 hover:text-white"
                  >
                    <span className="text-base">{item.icon}</span>
                    {item.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-sm text-rose-200 transition hover:bg-rose-500/10 hover:text-rose-100"
                >
                  <span className="text-base">🚪</span>
                  Logout
                </button>
              </nav>
            </motion.aside>
          </>
        ) : null}
      </AnimatePresence>
    </>
  );
}

export default Navbar;