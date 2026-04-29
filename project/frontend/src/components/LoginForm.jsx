import { useEffect, useRef, useState } from "react";
import { useGoogleLogin } from "@react-oauth/google";
import { AnimatePresence, motion } from "framer-motion";
import { storeAuthData } from "../utils/authStorage";

function LoginForm({ onLoginSuccess, isDark, t }) {
  const [authTab, setAuthTab] = useState("email");
  const [mode, setMode] = useState("login");
  const [step, setStep] = useState("google_done");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);
  const [pendingAuth, setPendingAuth] = useState(null);
  const [forgotStep, setForgotStep] = useState("request");
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotOtp, setForgotOtp] = useState("");
  const [forgotPassword, setForgotPassword] = useState("");
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState("");
  const [setupPassword, setSetupPassword] = useState("");
  const [setupConfirmPassword, setSetupConfirmPassword] = useState("");
  const [registerForm, setRegisterForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const otpRefs = useRef([]);

  const otpDigits = Array.from({ length: 6 }, (_, index) => otp[index] || "");
  const passwordStrength = getPasswordStrength(registerForm.password);

  const Spinner = () => (
    <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/45 border-t-white" />
  );

  useEffect(() => {
    if (resendCooldown <= 0) {
      return undefined;
    }

    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  useEffect(() => {
    if (mode === "register") {
      setStep("google_done");
      setOtp("");
      setResendCooldown(0);
      setError("");
      setInfo("");
    }
  }, [mode]);

  useEffect(() => {
    if (mode === "login") {
      setPendingAuth(null);
    }
  }, [mode]);

  const focusOtpIndex = (index) => {
    const clamped = Math.max(0, Math.min(5, index));
    otpRefs.current[clamped]?.focus();
  };

  const resetOtpState = () => {
    setOtp("");
    window.setTimeout(() => focusOtpIndex(0), 0);
  };

  const storeSession = (payload, shouldRemember) => {
    storeAuthData(payload, shouldRemember);
    onLoginSuccess();
  };

  const completeAuthOrPromptPassword = (payload, shouldRemember) => {
    if (payload.needs_password_setup) {
      setPendingAuth({ ...payload, rememberMe: shouldRemember });
      setSetupPassword("");
      setSetupConfirmPassword("");
      setMode("setup-password");
      setError("");
      setInfo("Set a password for this profile to finish signing in.");
      return;
    }

    storeSession(payload, shouldRemember);
  };

  const handleGoogleAuth = async (googleAccessToken) => {
    setLoading(true);
    setError("");
    setInfo("");

    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/auth/google`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ token: googleAccessToken }),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.detail || t.googleSignInFailed);
      }

      if (payload.skip_otp) {
        completeAuthOrPromptPassword(payload, true);
        return;
      }

      setEmail(payload.email || "");
      setStep("otp_entry");
      setInfo(`We've sent a 6-digit code to ${payload.email || "your email"}`);
      setResendCooldown(30);
      resetOtpState();
    } catch (backendError) {
      setError(backendError.message || t.googleSignInFailed);
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async (otpValue) => {
    if (loading || otpValue.length !== 6) {
      return;
    }

    setLoading(true);
    setError("");
    setInfo("");

    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/auth/verify-otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, otp: otpValue }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || "OTP verification failed.");
      }

      completeAuthOrPromptPassword(data, true);
    } catch (verifyError) {
      setError(verifyError.message || "OTP verification failed.");
      resetOtpState();
    } finally {
      setLoading(false);
    }
  };

  const resendOtp = async () => {
    if (loading || resendCooldown > 0 || !email) {
      return;
    }

    setLoading(true);
    setError("");
    setInfo("");

    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/auth/resend-otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || "Failed to resend OTP.");
      }

      setInfo("A new 6-digit code was sent to your email.");
      setResendCooldown(30);
      resetOtpState();
    } catch (resendError) {
      setError(resendError.message || "Failed to resend OTP.");
    } finally {
      setLoading(false);
    }
  };

  const handleOtpChange = (index, value) => {
    const digit = value.replace(/\D/g, "").slice(-1);
    if (!digit && value !== "") {
      return;
    }

    const nextDigits = [...otpDigits];
    nextDigits[index] = digit;
    const nextOtp = nextDigits.join("");
    setOtp(nextOtp);

    if (digit && index < 5) {
      focusOtpIndex(index + 1);
    }

    if (nextOtp.length === 6 && nextDigits.every((entry) => entry.length === 1)) {
      verifyOtp(nextOtp);
    }
  };

  const handleOtpKeyDown = (index, event) => {
    if (event.key === "Backspace" && !otpDigits[index] && index > 0) {
      focusOtpIndex(index - 1);
    }
  };

  const handleOtpPaste = (event) => {
    const pasted = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pasted) {
      return;
    }

    event.preventDefault();
    setOtp(pasted);

    if (pasted.length === 6) {
      verifyOtp(pasted);
      return;
    }

    focusOtpIndex(pasted.length);
  };

  const useDifferentAccount = () => {
    setAuthTab("email");
    setStep("google_done");
    setEmail("");
    setOtp("");
    setError("");
    setInfo("");
    setResendCooldown(0);
  };

  const googleLogin = useGoogleLogin({
    scope: "openid email profile",
    onSuccess: async (tokenResponse) => {
      if (!tokenResponse?.access_token) {
        setError(t.googleSignInFailed);
        return;
      }
      await handleGoogleAuth(tokenResponse.access_token);
    },
    onError: () => {
      setError(t.googleSignInFailed);
    },
  });

  const handleEmailSubmit = async (event) => {
    event.preventDefault();
    if (loading) {
      return;
    }

    setLoading(true);
    setError("");
    setInfo("");

    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || "Sign in failed.");
      }

      storeSession(data, rememberMe);
    } catch (loginError) {
      setError(loginError.message || "Sign in failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (event) => {
    event.preventDefault();
    if (loading) {
      return;
    }

    if (!registerForm.name.trim() || !registerForm.email.trim() || !registerForm.password) {
      setError(t?.register?.requiredError || "Name, email, and password are required.");
      return;
    }

    if (registerForm.password.length < 8) {
      setError(t?.register?.shortPasswordError || "Password must be at least 8 characters.");
      return;
    }

    if (registerForm.password !== registerForm.confirmPassword) {
      setError(t?.register?.mismatchError || "Passwords do not match.");
      return;
    }

    setLoading(true);
    setError("");
    setInfo("");

    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/auth/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: registerForm.name,
          email: registerForm.email,
          password: registerForm.password,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || "Could not create account.");
      }

      setInfo(data.message || t?.register?.createdSuffix || "Account created successfully.");
      setMode("login");
      setAuthTab("email");
      setEmail(registerForm.email);
      setPassword("");
      setRememberMe(true);
      setRegisterForm({
        name: "",
        email: registerForm.email,
        password: "",
        confirmPassword: "",
      });
    } catch (registerError) {
      setError(registerError.message || "Could not create account.");
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPasswordRequest = async (event) => {
    event.preventDefault();
    if (loading) {
      return;
    }

    setLoading(true);
    setError("");
    setInfo("");

    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/auth/forgot-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email: forgotEmail }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || "Could not send reset code.");
      }

      setForgotStep("reset");
      setForgotOtp("");
      setForgotPassword("");
      setForgotConfirmPassword("");
      setInfo(data.message || "Password reset code sent.");
    } catch (forgotError) {
      setError(forgotError.message || "Could not send reset code.");
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPasswordReset = async (event) => {
    event.preventDefault();
    if (loading) {
      return;
    }

    if (forgotPassword.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    if (forgotPassword !== forgotConfirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    setError("");
    setInfo("");

    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/auth/reset-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: forgotEmail,
          otp: forgotOtp,
          password: forgotPassword,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || "Could not reset password.");
      }

      storeSession(data, true);
    } catch (resetError) {
      setError(resetError.message || "Could not reset password.");
    } finally {
      setLoading(false);
    }
  };

  const handleSetupPassword = async (event) => {
    event.preventDefault();
    if (loading || !pendingAuth) {
      return;
    }

    if (setupPassword.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    if (setupPassword !== setupConfirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    setError("");
    setInfo("");

    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/auth/set-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${pendingAuth.access_token}`,
        },
        body: JSON.stringify({ password: setupPassword }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || "Could not set password.");
      }

      storeSession(data, pendingAuth.rememberMe ?? true);
    } catch (setupError) {
      setError(setupError.message || "Could not set password.");
    } finally {
      setLoading(false);
    }
  };

  const cardClass = isDark
    ? "border border-white/20 bg-white/10 shadow-2xl shadow-black/50 ring-1 ring-white/10"
    : "border border-slate-200 bg-white/80 shadow-2xl shadow-slate-300/60 ring-1 ring-white/70";
  const textClass = isDark ? "text-white" : "text-slate-900";
  const subTextClass = isDark ? "text-slate-300" : "text-slate-600";
  const inputClass = `w-full rounded-xl border px-4 py-3 outline-none transition-all duration-200 ${
    isDark
      ? "border-white/10 bg-white/5 text-white placeholder:text-slate-500 focus:border-cyan-400/60 focus:ring-1 focus:ring-cyan-400/20"
      : "border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 focus:border-cyan-400/70 focus:ring-1 focus:ring-cyan-400/20"
  }`;
  const tabClass = (active) =>
    `flex-1 rounded-full px-3 py-2 text-sm font-semibold transition ${
      active
        ? isDark
          ? "bg-cyan-400 text-slate-950"
          : "bg-cyan-500 text-white"
        : isDark
        ? "bg-white/5 text-slate-300 hover:bg-white/10"
        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
    }`;

  return (
    <section className="animate-fade-in-up relative flex h-full w-full items-center justify-center px-6 py-8 md:px-8">
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <div className={`h-48 w-48 rounded-full blur-3xl ${isDark ? "bg-blue-500/10" : "bg-blue-400/20"}`} />
      </div>

      <div className={`relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl p-8 backdrop-blur-xl ${cardClass}`}>
        <h2 className={`text-center font-display text-3xl font-semibold tracking-wide ${textClass}`}>
          {t.title}
        </h2>

        <div className="mt-6 overflow-hidden">
          <AnimatePresence mode="wait" initial={false}>
            {mode === "setup-password" ? (
              <motion.form
                key="setup-password"
                initial={{ opacity: 0, x: 14 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -14 }}
                transition={{ duration: 0.22 }}
                className="space-y-4"
                onSubmit={handleSetupPassword}
              >
                <div className="rounded-2xl border border-cyan-300/20 bg-cyan-500/10 p-4 text-center">
                  <h3 className={`text-lg font-semibold ${textClass}`}>Set a password</h3>
                  <p className={`mt-1 text-sm ${subTextClass}`}>
                    Your Google account is signed in. Add a password so you can log in with email next time.
                  </p>
                </div>

                <div>
                  <label className={`mb-1 block text-sm font-medium ${subTextClass}`}>New password</label>
                  <div className="relative">
                    <input
                      type={showRegisterPassword ? "text" : "password"}
                      value={setupPassword}
                      onChange={(event) => setSetupPassword(event.target.value)}
                      placeholder="Create a password"
                      className={`${inputClass} pr-12`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowRegisterPassword((prev) => !prev)}
                      className={`absolute right-3 top-1/2 -translate-y-1/2 text-lg ${subTextClass}`}
                      aria-label="Toggle password visibility"
                    >
                      {showRegisterPassword ? "🙈" : "👁️"}
                    </button>
                  </div>
                </div>

                <div>
                  <label className={`mb-1 block text-sm font-medium ${subTextClass}`}>Confirm password</label>
                  <div className="relative">
                    <input
                      type={showConfirmPassword ? "text" : "password"}
                      value={setupConfirmPassword}
                      onChange={(event) => setSetupConfirmPassword(event.target.value)}
                      placeholder="Confirm password"
                      className={`${inputClass} pr-12`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      className={`absolute right-3 top-1/2 -translate-y-1/2 text-lg ${subTextClass}`}
                      aria-label="Toggle confirm password visibility"
                    >
                      {showConfirmPassword ? "🙈" : "👁️"}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-4 py-3 text-sm font-semibold text-slate-950 transition-all duration-300 hover:scale-[1.01] hover:from-cyan-300 hover:to-blue-400 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? "Saving password..." : "Save password"}
                </button>
              </motion.form>
            ) : mode === "forgot" ? (
              forgotStep === "request" ? (
                <motion.form
                  key="forgot-request"
                  initial={{ opacity: 0, x: 14 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -14 }}
                  transition={{ duration: 0.22 }}
                  className="space-y-4"
                  onSubmit={handleForgotPasswordRequest}
                >
                  <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-center">
                    <h3 className={`text-lg font-semibold ${textClass}`}>Reset your password</h3>
                    <p className={`mt-1 text-sm ${subTextClass}`}>
                      Enter your email and we will send a reset code.
                    </p>
                  </div>

                  <div>
                    <label className={`mb-1 block text-sm font-medium ${subTextClass}`}>Email</label>
                    <input
                      type="email"
                      value={forgotEmail}
                      onChange={(event) => setForgotEmail(event.target.value)}
                      placeholder="you@example.com"
                      className={inputClass}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-4 py-3 text-sm font-semibold text-slate-950 transition-all duration-300 hover:scale-[1.01] active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {loading ? "Sending code..." : "Send reset code"}
                  </button>

                  <button
                    type="button"
                    onClick={() => setMode("login")}
                    className={`w-full text-sm underline underline-offset-4 ${isDark ? "text-cyan-300" : "text-cyan-700"}`}
                  >
                    Back to sign in
                  </button>
                </motion.form>
              ) : (
                <motion.form
                  key="forgot-reset"
                  initial={{ opacity: 0, x: 14 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -14 }}
                  transition={{ duration: 0.22 }}
                  className="space-y-4"
                  onSubmit={handleForgotPasswordReset}
                >
                  <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-center">
                    <h3 className={`text-lg font-semibold ${textClass}`}>Enter reset code</h3>
                    <p className={`mt-1 text-sm ${subTextClass}`}>We sent a code to {forgotEmail}.</p>
                  </div>

                  <div>
                    <label className={`mb-1 block text-sm font-medium ${subTextClass}`}>Reset code</label>
                    <input
                      type="text"
                      value={forgotOtp}
                      onChange={(event) => setForgotOtp(event.target.value.replace(/\D/g, "").slice(-6))}
                      maxLength={6}
                      inputMode="numeric"
                      placeholder="6-digit code"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={`mb-1 block text-sm font-medium ${subTextClass}`}>New password</label>
                    <input
                      type="password"
                      value={forgotPassword}
                      onChange={(event) => setForgotPassword(event.target.value)}
                      placeholder="New password"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={`mb-1 block text-sm font-medium ${subTextClass}`}>Confirm password</label>
                    <input
                      type="password"
                      value={forgotConfirmPassword}
                      onChange={(event) => setForgotConfirmPassword(event.target.value)}
                      placeholder="Confirm new password"
                      className={inputClass}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-4 py-3 text-sm font-semibold text-slate-950 transition-all duration-300 hover:scale-[1.01] active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {loading ? "Resetting..." : "Reset password"}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setForgotStep("request");
                      setMode("login");
                    }}
                    className={`w-full text-sm underline underline-offset-4 ${isDark ? "text-cyan-300" : "text-cyan-700"}`}
                  >
                    Back to sign in
                  </button>
                </motion.form>
              )
            ) : mode === "register" ? (
              <motion.form
                key="register"
                initial={{ opacity: 0, x: 14 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -14 }}
                transition={{ duration: 0.22 }}
                className="space-y-4"
                onSubmit={handleRegisterSubmit}
              >
                <div>
                  <label className={`mb-1 block text-sm font-medium ${subTextClass}`}>{t.register.nameLabel}</label>
                  <input
                    value={registerForm.name}
                    onChange={(event) => setRegisterForm((prev) => ({ ...prev, name: event.target.value }))}
                    placeholder={t.register.namePlaceholder}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={`mb-1 block text-sm font-medium ${subTextClass}`}>{t.register.emailLabel}</label>
                  <input
                    type="email"
                    value={registerForm.email}
                    onChange={(event) => setRegisterForm((prev) => ({ ...prev, email: event.target.value }))}
                    placeholder={t.register.emailPlaceholder}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={`mb-1 block text-sm font-medium ${subTextClass}`}>
                    {t.register.passwordLabel}
                  </label>
                  <div className="relative">
                    <input
                      type={showRegisterPassword ? "text" : "password"}
                      value={registerForm.password}
                      onChange={(event) => setRegisterForm((prev) => ({ ...prev, password: event.target.value }))}
                      placeholder={t.register.passwordPlaceholder}
                      className={`${inputClass} pr-12`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowRegisterPassword((prev) => !prev)}
                      className={`absolute right-3 top-1/2 -translate-y-1/2 text-lg ${subTextClass}`}
                      aria-label="Toggle password visibility"
                    >
                      {showRegisterPassword ? "🙈" : "👁️"}
                    </button>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200">
                    <div
                      className={`h-full rounded-full transition-all ${passwordStrength.barClass}`}
                      style={{ width: `${passwordStrength.percent}%` }}
                    />
                  </div>
                  <p className={`mt-1 text-xs ${subTextClass}`}>{passwordStrength.label}</p>
                </div>

                <div>
                  <label className={`mb-1 block text-sm font-medium ${subTextClass}`}>
                    {t.register.confirmPasswordLabel}
                  </label>
                  <div className="relative">
                    <input
                      type={showConfirmPassword ? "text" : "password"}
                      value={registerForm.confirmPassword}
                      onChange={(event) =>
                        setRegisterForm((prev) => ({ ...prev, confirmPassword: event.target.value }))
                      }
                      placeholder={t.register.confirmPasswordPlaceholder}
                      className={`${inputClass} pr-12`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      className={`absolute right-3 top-1/2 -translate-y-1/2 text-lg ${subTextClass}`}
                      aria-label="Toggle confirm password visibility"
                    >
                      {showConfirmPassword ? "🙈" : "👁️"}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-xl bg-gradient-to-r from-blue-500 to-cyan-400 px-4 py-3 text-sm font-semibold text-white transition-all duration-300 hover:scale-[1.01] hover:from-blue-400 hover:to-cyan-300 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? t.register.creatingAccount : t.register.createAccount}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMode("login");
                    setAuthTab("email");
                  }}
                  className={`w-full text-sm underline underline-offset-4 ${isDark ? "text-cyan-300" : "text-cyan-700"}`}
                >
                  {t.register.haveAccount} {t.register.signIn}
                </button>
              </motion.form>
            ) : step === "otp_entry" ? (
              <motion.div
                key="otp_entry"
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                transition={{ duration: 0.22 }}
                className="space-y-4"
              >
                <div className="text-center">
                  <h3 className={`text-xl font-semibold ${textClass}`}>Check your email</h3>
                  <p className={`mt-1 text-sm ${subTextClass}`}>Enter the 6-digit code sent to {email}</p>
                </div>

                <div className="flex items-center justify-center gap-2" onPaste={handleOtpPaste}>
                  {otpDigits.map((digit, index) => (
                    <input
                      key={`otp-${index}`}
                      ref={(element) => {
                        otpRefs.current[index] = element;
                      }}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={(event) => handleOtpChange(index, event.target.value)}
                      onKeyDown={(event) => handleOtpKeyDown(index, event)}
                      className={`h-12 w-11 rounded-lg border text-center text-xl font-semibold tracking-widest outline-none transition ${
                        isDark
                          ? "border-cyan-400/30 bg-slate-900/70 text-cyan-200 focus:border-cyan-300"
                          : "border-cyan-500/30 bg-white text-slate-900 focus:border-cyan-500"
                      }`}
                    />
                  ))}
                </div>

                <button
                  type="button"
                  disabled={loading || otp.length !== 6}
                  onClick={() => verifyOtp(otp)}
                  className="w-full rounded-xl bg-gradient-to-r from-blue-500 to-cyan-400 px-4 py-3 text-sm font-semibold text-white transition-all duration-300 hover:scale-[1.01] active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? "Verifying..." : "Verify"}
                </button>

                <div className="flex items-center justify-between text-sm">
                  <button
                    type="button"
                    onClick={resendOtp}
                    disabled={loading || resendCooldown > 0}
                    className={`transition ${isDark ? "text-cyan-300" : "text-cyan-700"} disabled:cursor-not-allowed disabled:opacity-50`}
                  >
                    {resendCooldown > 0 ? `Resend OTP in ${resendCooldown}s` : "Resend OTP"}
                  </button>

                  <button
                    type="button"
                    onClick={useDifferentAccount}
                    className={`${isDark ? "text-slate-300" : "text-slate-600"} underline underline-offset-2`}
                  >
                    Use a different account
                  </button>
                </div>
              </motion.div>
            ) : (
              <motion.form
                key="email"
                initial={{ opacity: 0, x: 14 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -14 }}
                transition={{ duration: 0.22 }}
                className="space-y-4"
                onSubmit={handleEmailSubmit}
              >
                <div>
                  <label className={`mb-1 block text-sm font-medium ${subTextClass}`}>Email or Username</label>
                  <input
                    type="text"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@example.com"
                    className={inputClass}
                    autoComplete="username"
                  />
                </div>

                <div>
                  <label className={`mb-1 block text-sm font-medium ${subTextClass}`}>Password</label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      placeholder="Enter password"
                      className={`${inputClass} pr-12`}
                      autoComplete="current-password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className={`absolute right-3 top-1/2 -translate-y-1/2 text-lg ${subTextClass}`}
                      aria-label="Toggle password visibility"
                    >
                      {showPassword ? "🙈" : "👁️"}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 text-sm">
                  <label className={`flex items-center gap-2 ${subTextClass}`}>
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(event) => setRememberMe(event.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-cyan-500 focus:ring-cyan-400"
                    />
                    Remember me
                  </label>

                  <button
                    type="button"
                    onClick={() => {
                      setMode("forgot");
                      setForgotStep("request");
                      setForgotEmail(email);
                      setInfo("");
                      setError("");
                    }}
                    className={`underline underline-offset-4 ${isDark ? "text-cyan-300" : "text-cyan-700"}`}
                  >
                    Forgot password?
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-4 py-3 text-sm font-semibold text-slate-950 transition-all duration-300 hover:scale-[1.01] hover:from-cyan-300 hover:to-blue-400 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? "Signing in..." : "Sign In"}
                </button>

                <div className="flex items-center gap-3 text-xs uppercase tracking-[0.3em]">
                  <span className={`h-px flex-1 ${isDark ? "bg-white/15" : "bg-slate-300"}`} />
                  <span className={subTextClass}>or</span>
                  <span className={`h-px flex-1 ${isDark ? "bg-white/15" : "bg-slate-300"}`} />
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setError("");
                    setInfo("");
                    googleLogin();
                  }}
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-900 transition-all duration-300 hover:scale-[1.01] hover:bg-slate-50 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? <Spinner /> : <span className="text-base leading-none">G</span>}
                  <span>{t.continueWithGoogle}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setMode("register")}
                  className={`w-full text-sm underline underline-offset-4 ${isDark ? "text-cyan-300" : "text-cyan-700"}`}
                >
                  Don't have an account? Sign up
                </button>
              </motion.form>
            )}
          </AnimatePresence>
        </div>

        {info ? (
          <p
            className={`mt-4 rounded-lg border px-3 py-2 text-sm ${
              isDark
                ? "border-cyan-300/20 bg-cyan-500/10 text-cyan-200"
                : "border-cyan-400/20 bg-cyan-500/10 text-cyan-700"
            }`}
          >
            {info}
          </p>
        ) : null}

        {error ? (
          <p
            className={`mt-4 rounded-lg border px-3 py-2 text-sm ${
              isDark ? "border-rose-400/20 bg-rose-500/10 text-rose-200" : "border-rose-400/20 bg-rose-50 text-rose-600"
            }`}
          >
            {error}
          </p>
        ) : null}
      </div>
    </section>
  );
}

function getPasswordStrength(password) {
  if (!password) {
    return {
      label: "Use at least 8 characters with mixed letters and numbers.",
      percent: 0,
      barClass: "bg-slate-300",
    };
  }

  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (score <= 2) {
    return {
      label: "Weak password",
      percent: 30,
      barClass: "bg-rose-500",
    };
  }

  if (score === 3) {
    return {
      label: "Good password",
      percent: 65,
      barClass: "bg-amber-400",
    };
  }

  return {
    label: "Strong password",
    percent: 100,
    barClass: "bg-emerald-500",
  };
}

export default LoginForm;
