import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Features from "../components/Features";
import Footer from "../components/Footer";
import Hero from "../components/Hero";
import Navbar from "../components/Navbar";
import OffersBanner from "../components/OffersBanner";
import PersonalizedSection from "../components/PersonalizedSection";
import QuickBooking from "../components/QuickBooking";
import TrendingDestinations from "../components/TrendingDestinations";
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

function Home() {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);

  const accessToken = getStoredAuthValue("access_token");
  const storedUserName = getStoredAuthValue("user_name") || "Traveler";
  const storedUserPicture = getStoredAuthValue("user_picture") || "";
  const decodedToken = decodeJwtPayload(accessToken);
  const userEmail = decodedToken?.sub || "traveler@nomad.ai";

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
      <Hero userName={storedUserName} userEmail={userEmail} />
      <QuickBooking />
      <PersonalizedSection userName={storedUserName} />
      <TrendingDestinations />
      <OffersBanner />
      <Features />
      <Footer />
    </main>
  );
}

export default Home;
