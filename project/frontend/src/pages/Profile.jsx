import { motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import ProfileForm from "../components/ProfileForm";
import ProfileMap from "../components/ProfileMap";
import { getStoredAuthValue } from "../utils/authStorage";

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

function Profile() {
  const navigate = useNavigate();
  const accessToken = getStoredAuthValue("access_token");
  const storedUserName = getStoredAuthValue("user_name") || "Traveler";
  const storedUserPicture = getStoredAuthValue("user_picture") || "";

  const [ready, setReady] = useState(false);
  const [visitedLocations, setVisitedLocations] = useState([]);

  const userEmail = useMemo(() => decodeJwtPayload(accessToken)?.sub || "traveler@nomad.ai", [accessToken]);

  useEffect(() => {
    if (!accessToken) {
      navigate("/login", { replace: true });
      return;
    }
    setReady(true);
  }, [accessToken, navigate]);

  if (!ready) {
    return null;
  }

  return (
    <main className="min-h-screen bg-[#020617] text-white">
      <Navbar userName={storedUserName} userPicture={storedUserPicture} />

      <section className="mx-auto flex h-screen max-w-[1800px] flex-col gap-4 px-4 pb-4 pt-28 md:px-6 lg:flex-row lg:gap-5 lg:px-8">
        <motion.div
          id="profile-map-section"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="relative z-0 min-h-[48vh] w-full overflow-hidden rounded-2xl border border-white/10 bg-slate-950/50 lg:h-[calc(100vh-8.5rem)] lg:w-[65%]"
          style={{ isolation: "isolate", zIndex: 0 }}
        >
          <ProfileMap locations={visitedLocations} onLocationsChange={setVisitedLocations} />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.08, ease: "easeOut" }}
          className="relative z-10 h-[calc(100vh-8.5rem)] w-full overflow-hidden rounded-2xl border border-white/10 bg-white/5 backdrop-blur-xl lg:w-[35%]"
        >
          <ProfileForm
            userEmail={userEmail}
            visitedLocations={visitedLocations}
            onVisitedLocationsChange={setVisitedLocations}
          />
        </motion.div>
      </section>
    </main>
  );
}

export default Profile;
