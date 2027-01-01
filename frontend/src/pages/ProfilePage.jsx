import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./ProfilePage.css";
import {
  getCurrentUser,
  updateProfile,
  uploadProfilePhoto,
  removeProfilePhoto,
} from "../services/userService";

const ACTIVITY_OPTIONS = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
];

const GOAL_OPTIONS = [
  { value: "lose_fat", label: "Lose Fat" },
  { value: "build_muscle", label: "Build Muscle" },
  { value: "maintain", label: "Maintain" },
];

const PROFILE_FIELDS = [
  "firstName",
  "lastName",
  "email",
  "height",
  "weight",
  "activityLevel",
  "goal",
  "profilePicture",
];

const API_URL =
  process.env.REACT_APP_API_URL || "http://localhost:5000";

function getInitialProfile() {
  return {
    firstName: "",
    lastName: "",
    email: "",
    height: "",
    weight: "",
    activityLevel: "",
    goal: "",
    profilePicture: "",
    gender: "",
  };
}

function getCompletion(profile) {
  // Profile photo is intentionally part of completion.
  // Removing it therefore reduces the completion percentage.
  const completed = PROFILE_FIELDS.filter((field) => {
    const value = profile[field];

    if (value === null || value === undefined) {
      return false;
    }

    return String(value).trim().length > 0;
  }).length;

  return Math.round(
    (completed / PROFILE_FIELDS.length) * 100
  );
}

function normalizeProfile(user) {
  return {
    firstName: user?.firstName ?? "",
    lastName: user?.lastName ?? "",
    email: user?.email ?? "",

    height:
      user?.height !== null && user?.height !== undefined
        ? String(user.height)
        : "",

    weight:
      user?.weight !== null && user?.weight !== undefined
        ? String(user.weight)
        : "",

    activityLevel: user?.activityLevel ?? "",
    goal: user?.goal ?? "",
    profilePicture: user?.profilePicture ?? "",
    gender: normalizeGender(user?.gender),
  };
}

function getProfileImageUrl(profilePicture) {
  if (!profilePicture) {
    return "";
  }

  if (
    profilePicture.startsWith("http://") ||
    profilePicture.startsWith("https://")
  ) {
    return profilePicture;
  }

  return `${API_URL}${profilePicture.startsWith("/") ? "" : "/"
    }${profilePicture}`;
}


function normalizeGender(gender) {
  if (!gender) {
    return "";
  }

  const value = String(gender).trim().toLowerCase();

  if (value === "male" || value === "female") {
    return value;
  }

  return "";
}

function getAvatarVideoSrc(gender) {
  const normalizedGender = normalizeGender(gender);

  if (normalizedGender === "male") {
    return "/avatars/male_video.mp4";
  }

  if (normalizedGender === "female") {
    return "/avatars/female_video.mp4";
  }

  return "";
}

function AvatarVideo({ gender, className = "", label = "" }) {
  const src = getAvatarVideoSrc(gender);

  if (!src) {
    return null;
  }

  return (
    <video
      className={className}
      src={src}
      autoPlay
      loop
      muted
      playsInline
      preload="auto"
      aria-label={label}
      style={{
        width: "100%",
        height: "100%",
        maxWidth: "100%",
        maxHeight: "100%",
        display: "block",
        objectFit: "cover",
        objectPosition: "center",
        pointerEvents: "none",
      }}
    />
  );
}

function getInitials(firstName, lastName) {
  const first = firstName?.trim()?.charAt(0) || "";
  const last = lastName?.trim()?.charAt(0) || "";

  return (
    `${first}${last}`.toUpperCase() || "U"
  );
}

function getCachedUser() {
  try {
    return JSON.parse(localStorage.getItem("user") || "{}");
  } catch {
    return {};
  }
}

function mergeUserForProfile(serverUser, fallbackUser = {}) {
  return {
    ...fallbackUser,
    ...serverUser,
    // Some profile endpoints/updates may omit gender. Keep the
    // authenticated user's gender so the correct animated avatar
    // remains visible after navigating back without pressing Save.
    gender: normalizeGender(
      serverUser?.gender || fallbackUser?.gender
    ),
  };
}

export default function ProfilePage() {
  const navigate = useNavigate();
  const { logout } = useAuth();

  const [profile, setProfile] = useState(getInitialProfile);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [imageError, setImageError] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoMessage, setPhotoMessage] = useState("");
  const [photoError, setPhotoError] = useState("");

  const fileInputRef = useRef(null);

  const openPhotoPicker = () => {
    if (photoBusy || saving) {
      return;
    }

    fileInputRef.current?.click();
  };

  const handlePhotoChange = async (event) => {
    const file = event.target.files?.[0];

    event.target.value = "";

    if (!file) {
      return;
    }

    setPhotoMessage("");
    setPhotoError("");

    if (!file.type.startsWith("image/")) {
      setPhotoError("Please select an image file.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setPhotoError("Image must be 5 MB or smaller.");
      return;
    }

    try {
      setPhotoBusy(true);

      const response = await uploadProfilePhoto(file);

      if (response?.user) {
        const cachedUser = getCachedUser();
        const mergedUser = mergeUserForProfile(response.user, cachedUser);

        setProfile(normalizeProfile(mergedUser));

        localStorage.setItem(
          "user",
          JSON.stringify(mergedUser)
        );

        setImageError(false);
      }

      setPhotoMessage("Profile photo updated.");
    } catch (err) {
      setPhotoError(
        err?.message || "Unable to update profile photo."
      );
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleRemovePhoto = async () => {
    if (photoBusy || saving || !profile.profilePicture) {
      return;
    }

    setPhotoMessage("");
    setPhotoError("");

    try {
      setPhotoBusy(true);

      const response = await removeProfilePhoto();

      if (response?.user) {
        const cachedUser = getCachedUser();
        const mergedUser = mergeUserForProfile(response.user, cachedUser);

        setProfile(normalizeProfile(mergedUser));

        localStorage.setItem(
          "user",
          JSON.stringify(mergedUser)
        );
      } else {
        setProfile((previous) => ({
          ...previous,
          profilePicture: "",
        }));
      }

      setImageError(false);
      setPhotoMessage("Profile photo removed.");
    } catch (err) {
      setPhotoError(
        err?.message || "Unable to remove profile photo."
      );
    } finally {
      setPhotoBusy(false);
    }
  };

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      try {
        setLoading(true);
        setError("");

        const response = await getCurrentUser();

        if (!active) {
          return;
        }

        const user = response?.user;

        if (!user) {
          throw new Error(
            "User information was not returned by the server."
          );
        }

        const cachedUser = getCachedUser();
        const mergedUser = mergeUserForProfile(user, cachedUser);

        setProfile(normalizeProfile(mergedUser));
        setImageError(false);
      } catch (err) {
        if (!active) {
          return;
        }

        setError(
          err?.message ||
          "Unable to load your profile. Please try again."
        );
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadProfile();

    return () => {
      active = false;
    };
  }, []);

  const completion = useMemo(
    () => getCompletion(profile),
    [profile]
  );

  const ringCircumference = 2 * Math.PI * 26;

  const ringOffset =
    ringCircumference *
    (1 - Math.min(completion, 100) / 100);

  const imageUrl = getProfileImageUrl(
    profile.profilePicture
  );

  const initials = getInitials(
    profile.firstName,
    profile.lastName
  );

  const avatarGender = normalizeGender(
    profile.gender || getCachedUser()?.gender
  );

  const animatedAvatarSrc = getAvatarVideoSrc(avatarGender);

  const updateField = (field) => (event) => {
    setSaved(false);
    setError("");

    setProfile((previous) => ({
      ...previous,
      [field]: event.target.value,
    }));
  };

  const selectOption = (field, value) => {
    setSaved(false);
    setError("");

    setProfile((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const handleSave = async () => {
    if (saving) {
      return;
    }

    setSaved(false);
    setError("");

    const firstName = profile.firstName.trim();
    const lastName = profile.lastName.trim();
    const height = Number(profile.height);
    const weight = Number(profile.weight);

    if (!firstName || !lastName) {
      setError(
        "First name and last name are required."
      );
      return;
    }

    if (!profile.activityLevel) {
      setError(
        "Please select your activity level."
      );
      return;
    }

    if (!profile.goal) {
      setError("Please select your goal.");
      return;
    }

    if (
      !Number.isFinite(height) ||
      height < 100 ||
      height > 250
    ) {
      setError(
        "Height must be between 100 and 250 cm."
      );
      return;
    }

    if (
      !Number.isFinite(weight) ||
      weight < 30 ||
      weight > 300
    ) {
      setError(
        "Weight must be between 30 and 300 kg."
      );
      return;
    }

    try {
      setSaving(true);

      const response = await updateProfile({
        firstName,
        lastName,
        height,
        weight,
        goal: profile.goal,
        activityLevel: profile.activityLevel,
      });

      const updatedUser = response?.user;

      if (updatedUser) {
        // Preserve profile data that is not part of this save request.
        // Saving profile fields must never clear an existing profile photo.
        const mergedUser = {
          ...profile,
          ...updatedUser,
          profilePicture:
            updatedUser.profilePicture || profile.profilePicture || "",
          gender: updatedUser.gender ?? profile.gender ?? "",
        };

        const updatedProfile = normalizeProfile(mergedUser);

        setProfile(updatedProfile);
        setImageError(false);

        const cachedUser = {
          ...(JSON.parse(localStorage.getItem("user") || "{}")),
          ...updatedUser,
          profilePicture:
            updatedUser.profilePicture ||
            profile.profilePicture ||
            "",
          gender: updatedUser.gender ?? profile.gender ?? "",
        };

        localStorage.setItem(
          "user",
          JSON.stringify(cachedUser)
        );
      }

      setSaved(true);

      window.setTimeout(() => {
        setSaved(false);
      }, 2200);
    } catch (err) {
      setError(
        err?.message ||
        "Unable to save your profile. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  const Navbar = () => (
    <div className="nav-bar">
      <span className="logo">EvolveX</span>

      <div
        style={{
          display: "flex",
          gap: 24,
          alignItems: "center",
        }}
      >
        <span
          className="nav-link"
          onClick={() => navigate("/")}
        >
          Home
        </span>

        <span
          className="nav-link"
          onClick={() => navigate("/train")}
        >
          Train
        </span>

        <span
          className="nav-link"
          onClick={() => navigate("/schedule")}
        >
          Schedule
        </span>

        <span className="nav-link" onClick={() => navigate('/menu')}>
          Nutrition
        </span>

        <span
          className="nav-link"
          onClick={() => navigate("/dashboard")}
        >
          Track
        </span>

        <span className="nav-link on">
          Profile
        </span>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 18,
        }}
      >
        <span
          className="nav-link"
          onClick={handleLogout}
          title="Log out"
        >
          Log Out
        </span>

        <div
          className="avatar"
          style={{
            width: 34,
            height: 34,
            fontSize: 12,
            cursor: "pointer",
          }}
          onClick={() => navigate("/profile")}
          title="Profile"
        >
          {imageUrl && !imageError ? (
            <img
              src={imageUrl}
              alt={profile.firstName || "Profile"}
              style={{
                width: "100%",
                height: "100%",
                borderRadius: "50%",
                objectFit: "cover",
              }}
              onError={() => setImageError(true)}
            />
          ) : (
            <AvatarVideo
              gender={avatarGender}
              className="nav-avatar-video"
              label={`${avatarGender || "default"} EVOLVEX avatar`}
            />
          )}

          {(!imageUrl || imageError) && !animatedAvatarSrc && initials}
        </div>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div>
        <Navbar />

        <div className="profile-page">
          <main className="profile-card profile-card--loading">
            <div className="profile-loading">
              <div className="profile-loading__spinner" />
              <span>Loading profile...</span>
            </div>
          </main>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Navbar />

      <div className="profile-page">
        <main className="profile-card">
          <div className="profile-card__top">
            <div className="profile-card__identity">
              <div className="profile-avatar-wrap">
                <div className="profile-avatar">
                  {imageUrl && !imageError ? (
                    <img
                      src={imageUrl}
                      alt={`${profile.firstName} ${profile.lastName}`}
                      onError={() => setImageError(true)}
                    />
                  ) : (
                    <>
                      <AvatarVideo
                        gender={avatarGender}
                        className="profile-avatar-video"
                        label={`${avatarGender || "default"} EVOLVEX avatar`}
                      />
                      {!animatedAvatarSrc && (
                        <span>{initials}</span>
                      )}
                    </>
                  )}
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="profile-photo-input"
                  onChange={handlePhotoChange}
                  disabled={photoBusy}
                />

                <div className="profile-photo-actions">
                  <button
                    type="button"
                    className="profile-photo-action profile-photo-action--primary"
                    onClick={openPhotoPicker}
                    disabled={photoBusy}
                  >
                    {photoBusy
                      ? "Updating..."
                      : imageUrl
                        ? "Change photo"
                        : "Add photo"}
                  </button>

                  {imageUrl && (
                    <button
                      type="button"
                      className="profile-photo-action profile-photo-action--remove"
                      onClick={handleRemovePhoto}
                      disabled={photoBusy}
                      aria-label="Remove profile photo"
                      title="Remove profile photo"
                    >
                      <span className="profile-photo-trash" aria-hidden="true">
                        <svg viewBox="0 0 24 24" focusable="false">
                          <path d="M9 3h6l1 2h4v2H4V5h4l1-2Zm-3 6h12l-.8 11.2A2 2 0 0 1 15.2 22H8.8a2 2 0 0 1-2-1.8L6 9Zm4 2v8h2v-8h-2Zm4 0v8h2v-8h-2Z" />
                        </svg>
                      </span>
                    </button>
                  )}
                </div>

                {!imageUrl && (
                  <p className="profile-photo-hint">
                    Add a profile photo to personalize your account.
                  </p>
                )}
              </div>

              <div className="profile-card__name-block">
                <h2 className="profile-card__name">
                  {[
                    profile.firstName,
                    profile.lastName,
                  ]
                    .filter(Boolean)
                    .join(" ") || "Your Profile"}
                </h2>

                <p className="profile-card__status">
                  <span className="profile-card__check">
                    ✓
                  </span>

                  Profile {completion}% complete
                </p>
              </div>
            </div>

            <div
              className="completion-ring"
              role="img"
              aria-label={`Profile ${completion}% complete`}
            >
              <svg
                viewBox="0 0 64 64"
                className="completion-ring__svg"
                aria-hidden="true"
              >
                <circle
                  className="completion-ring__track"
                  cx="32"
                  cy="32"
                  r="26"
                />

                <circle
                  className="completion-ring__progress"
                  cx="32"
                  cy="32"
                  r="26"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                />
              </svg>

              <span className="completion-ring__label">
                {completion}%
              </span>
            </div>
          </div>

          {error && (
            <div
              className="profile-message profile-message--error"
              role="alert"
            >
              {error}
            </div>
          )}

          {saved && (
            <div
              className="profile-message profile-message--success"
              role="status"
            >
              Profile updated successfully.
            </div>
          )}

          <div className="profile-form">
            <div className="field-row">
              <div className="field">
                <label
                  className="field__label"
                  htmlFor="firstName"
                >
                  First name
                </label>

                <input
                  id="firstName"
                  className="field__input"
                  type="text"
                  value={profile.firstName}
                  onChange={updateField(
                    "firstName"
                  )}
                  autoComplete="given-name"
                  disabled={saving}
                />
              </div>

              <div className="field">
                <label
                  className="field__label"
                  htmlFor="lastName"
                >
                  Last name
                </label>

                <input
                  id="lastName"
                  className="field__input"
                  type="text"
                  value={profile.lastName}
                  onChange={updateField(
                    "lastName"
                  )}
                  autoComplete="family-name"
                  disabled={saving}
                />
              </div>
            </div>

            <div className="field field--full">
              <label
                className="field__label"
                htmlFor="email"
              >
                Email
              </label>

              <input
                id="email"
                className="field__input"
                type="email"
                value={profile.email}
                readOnly
                aria-readonly="true"
                title="Email cannot be changed from this page"
              />
            </div>

            <div
              className="profile-divider"
              role="separator"
            />

            <div className="field-row">
              <div className="field">
                <label
                  className="field__label"
                  htmlFor="height"
                >
                  Height (cm)
                </label>

                <input
                  id="height"
                  className="field__input"
                  type="number"
                  min="100"
                  max="250"
                  inputMode="decimal"
                  value={profile.height}
                  onChange={updateField("height")}
                  disabled={saving}
                />
              </div>

              <div className="field">
                <label
                  className="field__label"
                  htmlFor="weight"
                >
                  Weight (kg)
                </label>

                <input
                  id="weight"
                  className="field__input"
                  type="number"
                  min="30"
                  max="300"
                  inputMode="decimal"
                  value={profile.weight}
                  onChange={updateField("weight")}
                  disabled={saving}
                />
              </div>
            </div>

            <div className="segmented-block">
              <span className="segmented-block__label">
                Activity level
              </span>

              <div
                className="segmented"
                role="group"
                aria-label="Activity level"
              >
                {ACTIVITY_OPTIONS.map(
                  (option) => (
                    <button
                      type="button"
                      key={option.value}
                      className={
                        "segmented__option" +
                        (profile.activityLevel ===
                          option.value
                          ? " segmented__option--active"
                          : "")
                      }
                      onClick={() =>
                        selectOption(
                          "activityLevel",
                          option.value
                        )
                      }
                      aria-pressed={
                        profile.activityLevel ===
                        option.value
                      }
                      disabled={saving}
                    >
                      {option.label}
                    </button>
                  )
                )}
              </div>
            </div>

            <div className="segmented-block">
              <span className="segmented-block__label">
                Goal
              </span>

              <div
                className="segmented"
                role="group"
                aria-label="Goal"
              >
                {GOAL_OPTIONS.map(
                  (option) => (
                    <button
                      type="button"
                      key={option.value}
                      className={
                        "segmented__option" +
                        (profile.goal ===
                          option.value
                          ? " segmented__option--active"
                          : "")
                      }
                      onClick={() =>
                        selectOption(
                          "goal",
                          option.value
                        )
                      }
                      aria-pressed={
                        profile.goal ===
                        option.value
                      }
                      disabled={saving}
                    >
                      {option.label}
                    </button>
                  )
                )}
              </div>
            </div>

            <div
              className="profile-divider"
              role="separator"
            />

            <button
              type="button"
              className="save-button"
              onClick={handleSave}
              disabled={saving}
            >
              {saving
                ? "Saving..."
                : saved
                  ? "Saved"
                  : "Save changes"}
            </button>
          </div>
        </main>
      </div>
    </div>
  );
}