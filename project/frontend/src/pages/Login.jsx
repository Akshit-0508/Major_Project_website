import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import LoginForm from "../components/LoginForm";
import TravelCollage from "../components/TravelCollage";
import { copy } from "../constants/authCopy";
import { getStoredAuthValue } from "../utils/authStorage";

function Login() {
  const [theme, setTheme] = useState("dark");
  const [language, setLanguage] = useState("en");
  const navigate = useNavigate();
  const isDark = theme === "dark";
  const t = copy[language];

  useEffect(() => {
    if (getStoredAuthValue("access_token")) {
      navigate("/home", { replace: true });
    }
  }, [navigate]);

  return (
    <main
      className={`relative h-screen w-screen overflow-hidden ${
        isDark
          ? "bg-gradient-to-br from-black via-neutral-900 to-black"
          : "bg-gradient-to-br from-slate-100 via-white to-slate-200"
      }`}
    >
      <button
        type="button"
        onClick={() => setTheme((prev) => (prev === "dark" ? "light" : "dark"))}
        className={`absolute right-6 top-5 z-30 rounded-full border px-3 py-1.5 text-sm transition-all duration-300 ${
          isDark
            ? "border-white/25 bg-white/10 text-white hover:bg-white/20"
            : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
        }`}
        aria-label="Toggle dark and light mode"
      >
        ☀️
      </button>

      <div
        className={`absolute bottom-5 right-6 z-30 flex items-center gap-2 rounded-xl border px-3 py-2 text-xs ${
          isDark
            ? "border-white/20 bg-black/30 text-white/80"
            : "border-slate-300 bg-white/85 text-slate-700"
        } backdrop-blur-md`}
      >
        <span>{t.languageLabel}</span>
        <select
          value={language}
          onChange={(event) => setLanguage(event.target.value)}
          className={`rounded-md border px-2 py-1 text-xs outline-none ${
            isDark
              ? "border-white/20 bg-white/10 text-white"
              : "border-slate-300 bg-white text-slate-700"
          }`}
          aria-label="Language switcher"
        >
          <option value="en">English</option>
          <option value="es">Espanol</option>
          <option value="hi">Hinglish</option>
        </select>
      </div>

      <div className="animate-fade-in flex h-full w-full flex-col overflow-hidden md:flex-row">
        <div className="relative h-1/2 w-full bg-black md:h-full md:w-[60%]">
          <TravelCollage isDark={isDark} />
        </div>
        <div className="relative z-10 flex h-1/2 w-full items-center justify-center overflow-hidden bg-transparent md:h-full md:w-[40%] md:rounded-l-[2rem]">
          <div className="h-full w-full">
            <LoginForm
              onLoginSuccess={() => navigate("/home")}
              isDark={isDark}
              t={t}
            />
          </div>
        </div>
      </div>
    </main>
  );
}

export default Login;
