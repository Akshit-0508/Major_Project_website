import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";

const tabs = ["Flights", "Hotels", "Holiday Packages", "Trains", "Buses"];

const forms = {
  Flights: ["From", "To", "Departure", "Passengers"],
  Hotels: ["City", "Check-in", "Check-out", "Guests"],
  "Holiday Packages": ["Destination", "Budget", "Duration", "Travel Style"],
  Trains: ["From Station", "To Station", "Journey Date", "Class"],
  Buses: ["Source", "Destination", "Travel Date", "Seat Type"],
};

function QuickBooking() {
  const [activeTab, setActiveTab] = useState("Flights");

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-12 md:px-8 lg:px-12">
      <div className="rounded-[2rem] border border-white/10 bg-white/5 p-4 shadow-2xl shadow-black/20 backdrop-blur-xl md:p-6">
        <div className="flex items-center gap-3 overflow-x-auto border-b border-white/10 pb-4 text-sm text-slate-300">
          {tabs.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`relative whitespace-nowrap px-1 py-2 transition ${activeTab === tab ? "text-white" : "hover:text-white"}`}
            >
              {tab}
              {activeTab === tab ? (
                <motion.span
                  layoutId="active-booking-tab"
                  className="absolute inset-x-0 -bottom-[1px] h-[2px] rounded-full bg-gradient-to-r from-blue-500 to-cyan-400"
                />
              ) : null}
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25 }}
            className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4"
          >
            {forms[activeTab].map((field) => (
              <label key={field} className="block">
                <span className="mb-2 block text-xs uppercase tracking-[0.25em] text-slate-400">{field}</span>
                <input
                  type="text"
                  placeholder={field}
                  className="w-full rounded-2xl border border-white/10 bg-[#020617] px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-400"
                />
              </label>
            ))}
          </motion.div>
        </AnimatePresence>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            className="rounded-2xl bg-gradient-to-r from-blue-500 to-cyan-400 px-6 py-3 text-sm font-semibold text-white transition hover:scale-[1.01]"
          >
            Search {activeTab}
          </button>
        </div>
      </div>
    </section>
  );
}

export default QuickBooking;