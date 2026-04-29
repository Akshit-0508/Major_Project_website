import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getAuthStorage, getStoredAuthValue } from "../utils/authStorage";

const travelTypeOptions = [
  "🏖️ Beach",
  "🏔️ Mountains",
  "🏛️ Culture",
  "🌆 City",
  "🌿 Nature",
  "🎭 Nightlife",
  "🍜 Food",
  "🎒 Backpacking",
  "💎 Luxury",
];

const genderOptions = ["Male", "Female", "Non-binary", "Prefer not to say"];
const maritalOptions = ["Single", "Married", "In a relationship", "Prefer not to say"];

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

function toFlag(country = "") {
  const letters = country.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 2);
  if (letters.length !== 2) {
    return "🏳️";
  }
  return String.fromCodePoint(
    letters.charCodeAt(0) + 127397,
    letters.charCodeAt(1) + 127397
  );
}

function getContinentsCount(locations) {
  const resolveContinent = (lat, lon) => {
    if (lat > 35 && lon > -10 && lon < 60) return "Europe";
    if (lat > 5 && lon >= 60 && lon < 180) return "Asia";
    if (lat < -10 && lon > 110 && lon < 180) return "Oceania";
    if (lat > -35 && lat < 35 && lon > -20 && lon < 55) return "Africa";
    if (lat > 5 && lon < -30) return "North America";
    if (lat <= 5 && lon < -30) return "South America";
    return "Other";
  };

  return new Set(locations.map((location) => resolveContinent(location.lat, location.lon))).size;
}

function calculateAgeFromDob(dobString) {
  if (!dobString) {
    return "";
  }

  const dobDate = new Date(dobString);
  if (Number.isNaN(dobDate.getTime())) {
    return "";
  }

  const now = new Date();
  let age = now.getFullYear() - dobDate.getFullYear();
  const monthDiff = now.getMonth() - dobDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < dobDate.getDate())) {
    age -= 1;
  }
  return age >= 0 ? age : "";
}

function FieldSection({ delay = 0, children }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay }}
    >
      {children}
    </motion.div>
  );
}

function ProfileForm({ userEmail, visitedLocations, onVisitedLocationsChange }) {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [successToast, setSuccessToast] = useState(false);
  const [bucketInput, setBucketInput] = useState("");
  const [editMode, setEditMode] = useState(false);
  const [savedPhotoPreview, setSavedPhotoPreview] = useState(getStoredAuthValue("user_picture") || "");
  const [draftPhotoPreview, setDraftPhotoPreview] = useState(getStoredAuthValue("user_picture") || "");
  const [savedProfile, setSavedProfile] = useState(() => createDefaultProfile(userEmail));
  const [localForm, setLocalForm] = useState(() => createDefaultProfile(userEmail));

  const fileInputRef = useRef(null);
  const accessToken = getStoredAuthValue("access_token");
  const authStorage = getAuthStorage();

  const countriesCount = useMemo(
    () => new Set(visitedLocations.map((location) => location.country)).size,
    [visitedLocations]
  );
  const continentsCount = useMemo(() => getContinentsCount(visitedLocations), [visitedLocations]);

  useEffect(() => {
    let isMounted = true;

    const loadProfile = async () => {
      if (!accessToken) {
        return;
      }

      setLoading(true);
      setError("");

      try {
        const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/user/profile`, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        });
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.detail || "Failed to load profile.");
        }

        if (!isMounted) {
          return;
        }

        const nextProfile = mapProfileResponse(data, userEmail);
        setSavedProfile(nextProfile);
        setLocalForm(nextProfile);
        setSavedPhotoPreview(data.picture || getStoredAuthValue("user_picture") || "");
        setDraftPhotoPreview(data.picture || getStoredAuthValue("user_picture") || "");
        onVisitedLocationsChange(Array.isArray(data.visited_locations) ? data.visited_locations : []);
      } catch (profileError) {
        if (isMounted) {
          setError(profileError.message || "Failed to load profile.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadProfile();

    return () => {
      isMounted = false;
    };
  }, [accessToken, onVisitedLocationsChange, userEmail]);

  useEffect(() => {
    if (!editMode) {
      setDraftPhotoPreview(savedPhotoPreview);
      setBucketInput("");
      return;
    }

    setDraftPhotoPreview(savedPhotoPreview);
    setLocalForm(savedProfile);
  }, [editMode, savedPhotoPreview, savedProfile]);

  useEffect(() => {
    if (!successToast) {
      return undefined;
    }

    const timeoutId = window.setTimeout(() => setSuccessToast(false), 2000);
    return () => window.clearTimeout(timeoutId);
  }, [successToast]);

  const inputClass =
    "w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white placeholder-slate-500 outline-none transition-all duration-200 focus:border-cyan-400/50 focus:ring-1 focus:ring-cyan-400/30";

  const handleFieldChange = useCallback((field, value) => {
    setLocalForm((prev) => ({ ...prev, [field]: value }));
  }, []);

  const syncSelectionField = useCallback((field, value) => {
    setLocalForm((prev) => ({ ...prev, [field]: value }));
  }, []);

  const handlePhotoChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const value = typeof reader.result === "string" ? reader.result : "";
      if (!value) {
        return;
      }
      setDraftPhotoPreview(value);
    };
    reader.readAsDataURL(file);
  };

  const toggleSelection = (field, value) => {
    setLocalForm((prev) => {
      const exists = prev[field].includes(value);
      return {
        ...prev,
        [field]: exists ? prev[field].filter((item) => item !== value) : [...prev[field], value],
      };
    });
  };

  const addBucketTag = () => {
    const normalized = bucketInput.trim();
    if (!normalized) {
      return;
    }

    setLocalForm((prev) => {
      if (prev.bucketList.includes(normalized)) {
        return prev;
      }

      return { ...prev, bucketList: [...prev.bucketList, normalized] };
    });
    setBucketInput("");
  };

  const removeBucketTag = (tag) => {
    setLocalForm((prev) => ({ ...prev, bucketList: prev.bucketList.filter((item) => item !== tag) }));
  };

  const removeVisitedLocation = (id) => {
    onVisitedLocationsChange(visitedLocations.filter((location) => location.id !== id));
  };

  const handleCancel = () => {
    setLocalForm(savedProfile);
    setDraftPhotoPreview(savedPhotoPreview);
    setBucketInput("");
    setError("");
    setEditMode(false);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!accessToken || saving) {
      return;
    }

    setSaving(true);
    setError("");

    try {
      const payload = {
        name: localForm.name,
        age: localForm.age === "" ? null : Number(localForm.age),
        dob: localForm.dob || null,
        phone: `${localForm.phoneCode} ${localForm.phoneNumber}`.trim(),
        gender: localForm.gender || null,
        marital_status: localForm.maritalStatus || null,
        city_of_residence: localForm.cityOfResidence || null,
        travel_preferences: {
          types: localForm.travelTypes,
          bucket_list: localForm.bucketList,
        },
        visited_locations: visitedLocations,
      };

      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/user/profile`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || "Could not save profile.");
      }

      const nextProfile = mapProfileResponse(data, userEmail);
      setSavedProfile(nextProfile);
      setLocalForm(nextProfile);
      setSavedPhotoPreview(draftPhotoPreview);
      authStorage.setItem("user_name", data.name || "Traveler");
      if (draftPhotoPreview) {
        authStorage.setItem("user_picture", draftPhotoPreview);
      }
      setSuccessToast(true);
      setEditMode(false);
    } catch (saveError) {
      setError(saveError.message || "Could not save profile.");
    } finally {
      setSaving(false);
    }
  };

  const profile = editMode ? localForm : savedProfile;
  const profilePhotoPreview = editMode ? draftPhotoPreview : savedPhotoPreview;
  const avatarFallback = (
    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-700 to-slate-900 text-white">
      <svg viewBox="0 0 24 24" className="h-12 w-12 text-cyan-100" fill="currentColor" aria-hidden="true">
        <path d="M12 12a4.5 4.5 0 1 0-4.5-4.5A4.505 4.505 0 0 0 12 12Zm0 2c-4.418 0-8 2.239-8 5v1h16v-1c0-2.761-3.582-5-8-5Z" />
      </svg>
    </div>
  );

  return (
    <div className="relative h-full overflow-y-auto p-6 md:p-8">
      <AnimatePresence>
        {successToast ? (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="fixed right-6 top-24 z-[120] rounded-xl border border-emerald-300/30 bg-emerald-500/20 px-4 py-2 text-sm text-emerald-100"
          >
            Profile updated successfully ✓
          </motion.div>
        ) : null}
      </AnimatePresence>

      <form
        onSubmit={handleSubmit}
        onKeyDown={(event) => {
          if (event.key === "Enter" && event.target.tagName !== "TEXTAREA") {
            event.preventDefault();
          }
        }}
        className="space-y-8"
      >
        <div className="flex items-center justify-end gap-2">
          {!editMode ? (
            <button
              type="button"
              onClick={() => setEditMode(true)}
              className="inline-flex items-center gap-2 rounded-full border border-cyan-300/40 bg-transparent px-4 py-2 text-sm font-semibold text-cyan-200 transition hover:bg-cyan-400/10"
            >
              <span>✏️</span>
              Edit Profile
            </button>
          ) : (
            <>
              <button
                type="submit"
                disabled={saving || loading}
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-blue-500 to-cyan-400 px-4 py-2 text-sm font-semibold text-white transition hover:scale-[1.01] disabled:opacity-60"
              >
                <span>💾</span>
                {saving ? "Saving..." : "Save"}
              </button>
              <button
                type="button"
                onClick={handleCancel}
                className="inline-flex items-center gap-2 rounded-full border border-white/20 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                Cancel
              </button>
            </>
          )}
        </div>

        <FieldSection>
          <div className="flex flex-col items-center gap-3 text-center">
            {editMode ? (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="group relative h-32 w-32 overflow-hidden rounded-full border-2 border-cyan-400/50 shadow-[0_0_24px_rgba(34,211,238,0.25)]"
              >
                {profilePhotoPreview ? (
                  <img src={profilePhotoPreview} alt={profile.name} className="h-full w-full object-cover" />
                ) : (
                  avatarFallback
                )}
                <span className="absolute inset-0 flex items-center justify-center bg-black/60 text-xs text-white opacity-0 transition group-hover:opacity-100">
                  📷 Change Photo
                </span>
              </button>
            ) : (
              <div className="relative h-32 w-32 overflow-hidden rounded-full border-2 border-cyan-400/40 shadow-[0_0_24px_rgba(34,211,238,0.15)]">
                {profilePhotoPreview ? (
                  <img src={profilePhotoPreview} alt={profile.name} className="h-full w-full object-cover" />
                ) : (
                  avatarFallback
                )}
              </div>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoChange}
              className="hidden"
            />
            <div>
              <p className="font-display text-2xl font-semibold text-white">{profile.name}</p>
              <p className="text-sm text-slate-400">{profile.email}</p>
              <p className="mt-2 inline-flex rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3 py-1 text-xs text-cyan-200">
                Member since {profile.memberSince || "2026"}
              </p>
            </div>
          </div>
        </FieldSection>

        <FieldSection delay={0.05}>
          <div className="mb-3 flex items-end justify-between">
            <h3 className="font-display text-lg text-white">Personal Details</h3>
            <span className="h-[2px] w-12 rounded-full bg-cyan-400/80" />
          </div>

          <div className="space-y-3">
            <ProfileField label="Full Name" editMode={editMode}>
              {editMode ? (
                <input
                  className={inputClass}
                    value={localForm.name}
                    onChange={(event) => handleFieldChange("name", event.target.value)}
                  placeholder="Your full name"
                />
              ) : (
                <p className="text-white font-medium">{profile.name || "Not set"}</p>
              )}
            </ProfileField>

            <ProfileField label="Email" editMode={editMode}>
              <p className="text-white font-medium">{profile.email || "Not set"}</p>
            </ProfileField>

            <div className="grid grid-cols-2 gap-2">
              <ProfileField label="Age" editMode={editMode}>
                {editMode ? (
                  <input
                    type="number"
                    className={inputClass}
                    value={localForm.age}
                    onChange={(event) => handleFieldChange("age", event.target.value)}
                    placeholder="Age"
                  />
                ) : (
                  <p className="text-white font-medium">{profile.age || "Not set"}</p>
                )}
              </ProfileField>

              <ProfileField label="Date of Birth" editMode={editMode}>
                {editMode ? (
                  <input
                    type="date"
                    className={inputClass}
                    value={localForm.dob}
                    onChange={(event) => handleFieldChange("dob", event.target.value)}
                  />
                ) : (
                  <p className="text-white font-medium">{profile.dob || "Not set"}</p>
                )}
              </ProfileField>
            </div>

            <ProfileField label="Phone Number" editMode={editMode}>
              {editMode ? (
                <div className="grid grid-cols-[100px,1fr] gap-2">
                  <select
                    className={inputClass}
                    value={localForm.phoneCode}
                    onChange={(event) => syncSelectionField("phoneCode", event.target.value)}
                  >
                    <option value="+91">+91</option>
                    <option value="+1">+1</option>
                    <option value="+44">+44</option>
                    <option value="+81">+81</option>
                    <option value="+971">+971</option>
                  </select>
                  <input
                    type="tel"
                    className={inputClass}
                    value={localForm.phoneNumber}
                    onChange={(event) => handleFieldChange("phoneNumber", event.target.value)}
                    placeholder="Phone number"
                  />
                </div>
              ) : (
                <p className="text-white font-medium">
                  {profile.phoneCode && profile.phoneNumber
                    ? `${profile.phoneCode} ${profile.phoneNumber}`.trim()
                    : "Not set"}
                </p>
              )}
            </ProfileField>

            <ProfileField label="Gender" editMode={editMode}>
              {editMode ? (
                <div className="flex flex-wrap gap-2">
                  {genderOptions.map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => syncSelectionField("gender", option)}
                      className={`rounded-full border px-3 py-1.5 text-xs transition ${
                        localForm.gender === option
                          ? "border-cyan-300/70 bg-cyan-400/20 text-cyan-200"
                          : "border-white/10 bg-white/5 text-slate-400"
                      }`}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-white font-medium">{profile.gender || "Not set"}</p>
              )}
            </ProfileField>

            <ProfileField label="Marital Status" editMode={editMode}>
              {editMode ? (
                <div className="flex flex-wrap gap-2">
                  {maritalOptions.map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => syncSelectionField("maritalStatus", option)}
                      className={`rounded-full border px-3 py-1.5 text-xs transition ${
                        localForm.maritalStatus === option
                          ? "border-cyan-300/70 bg-cyan-400/20 text-cyan-200"
                          : "border-white/10 bg-white/5 text-slate-400"
                      }`}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-white font-medium">{profile.maritalStatus || "Not set"}</p>
              )}
            </ProfileField>

            <ProfileField label="City of Residence" editMode={editMode}>
              {editMode ? (
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                    📍
                  </span>
                  <input
                    className={`${inputClass} pl-10`}
                    value={localForm.cityOfResidence}
                    onChange={(event) => handleFieldChange("cityOfResidence", event.target.value)}
                    placeholder="City"
                  />
                </div>
              ) : (
                <p className="text-white font-medium">{profile.cityOfResidence || "Not set"}</p>
              )}
            </ProfileField>
          </div>
        </FieldSection>

        <FieldSection delay={0.1}>
          <div className="mb-3 flex items-end justify-between">
            <h3 className="font-display text-lg text-white">Travel Style</h3>
            <span className="h-[2px] w-12 rounded-full bg-cyan-400/80" />
          </div>

          {editMode ? (
            <div className="flex flex-wrap gap-2">
              {travelTypeOptions.map((option) => (
                <button
                  key={option}
                  type="button"
                    onClick={() => toggleSelection("travelTypes", option)}
                  className={`rounded-full border px-3 py-1.5 text-xs transition ${
                    localForm.travelTypes.includes(option)
                      ? "border-cyan-400/50 bg-cyan-400/20 text-cyan-300"
                      : "border-white/10 bg-white/5 text-slate-400"
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {profile.travelTypes.length ? (
                profile.travelTypes.map((option) => (
                  <span
                    key={option}
                    className="rounded-full border border-cyan-400/40 bg-cyan-400/10 px-3 py-1.5 text-xs text-cyan-100"
                  >
                    {option}
                  </span>
                ))
              ) : (
                <p className="text-sm text-slate-400">Not set</p>
              )}
            </div>
          )}

          <div className="mt-4">
            <label className="mb-1 block text-xs uppercase tracking-wider text-slate-400">
              Bucket List Destinations
            </label>
            {editMode ? (
              <>
                <input
                  className={inputClass}
                  value={bucketInput}
                  onChange={(event) => setBucketInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      addBucketTag();
                    }
                  }}
                  placeholder="Type destination and press Enter"
                />
                <div className="mt-2 flex flex-wrap gap-2">
                  {localForm.bucketList.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 rounded-full border border-amber-300/40 bg-amber-500/15 px-3 py-1 text-xs text-amber-100"
                    >
                      {tag}
                      <button type="button" onClick={() => removeBucketTag(tag)} className="text-amber-200">
                        ✕
                      </button>
                    </span>
                  ))}
                </div>
              </>
            ) : (
              <div className="mt-2 flex flex-wrap gap-2">
                {profile.bucketList.length ? (
                  profile.bucketList.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 rounded-full border border-amber-300/40 bg-amber-500/15 px-3 py-1 text-xs text-amber-100"
                    >
                      {tag}
                    </span>
                  ))
                ) : (
                  <p className="text-sm text-slate-400">Not set</p>
                )}
              </div>
            )}
          </div>
        </FieldSection>

        <FieldSection delay={0.15}>
          <div className="mb-3 flex items-end justify-between">
            <h3 className="font-display text-lg text-white">My Travel Map</h3>
            <span className="h-[2px] w-12 rounded-full bg-cyan-400/80" />
          </div>

          <p className="text-sm text-slate-300">
            {visitedLocations.length} Places • {countriesCount} Countries • {continentsCount} Continents
          </p>
          <button
            type="button"
            onClick={() => document.getElementById("profile-map-section")?.scrollIntoView({ behavior: "smooth" })}
            className="mt-1 text-xs text-cyan-300 underline underline-offset-4"
          >
            Add from map →
          </button>

          <div className="mt-3 max-h-36 space-y-2 overflow-y-auto pr-1">
            {visitedLocations.map((location) => (
              <div
                key={location.id}
                className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2"
              >
                <p className="text-xs text-slate-200">
                  {toFlag(location.country)} {location.city}
                </p>
                {editMode ? (
                  <button
                    type="button"
                    onClick={() => removeVisitedLocation(location.id)}
                    className="text-xs text-rose-300"
                  >
                    ✕
                  </button>
                ) : null}
              </div>
            ))}
            {!visitedLocations.length ? (
              <p className="text-xs text-slate-400">No locations pinned yet.</p>
            ) : null}
          </div>
        </FieldSection>

        {error ? (
          <p className="rounded-xl border border-rose-400/20 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
            {error}
          </p>
        ) : null}
      </form>
    </div>
  );
}

function createDefaultProfile(userEmail) {
  return {
    name: getStoredAuthValue("user_name") || "Traveler",
    email: userEmail,
    age: "",
    dob: "",
    phoneCode: "+91",
    phoneNumber: "",
    gender: "",
    maritalStatus: "",
    cityOfResidence: "",
    travelTypes: [],
    bucketList: [],
    memberSince: "",
  };
}

function mapProfileResponse(data, userEmail) {
  const travelPreferences = data.travel_preferences || {};
  const travelTypes = Array.isArray(travelPreferences) ? travelPreferences : travelPreferences.types || [];
  const bucketList = Array.isArray(travelPreferences) ? [] : travelPreferences.bucket_list || [];

  const incomingPhone = data.phone || "";
  const matchedPhone = incomingPhone.match(/^(\+\d{1,4})\s*(.*)$/);

  return {
    name: data.name || getStoredAuthValue("user_name") || "Traveler",
    email: data.email || userEmail,
    age: data.age ?? "",
    dob: data.dob || "",
    phoneCode: matchedPhone ? matchedPhone[1] : "+91",
    phoneNumber: matchedPhone ? matchedPhone[2] : incomingPhone,
    gender: data.gender || "",
    maritalStatus: data.marital_status || "",
    cityOfResidence: data.city_of_residence || "",
    travelTypes,
    bucketList,
    memberSince: data.created_at || "",
  };
}

function ProfileField({ label, editMode, children }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
      <label className="mb-1 block text-xs uppercase tracking-wider text-slate-400">{label}</label>
      {children}
    </div>
  );
}

export default ProfileForm;
