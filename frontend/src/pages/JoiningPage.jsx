import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './JoiningPage.css';
import '../styles/theme.css';
import { joinAccount, loginAccount } from '../services/authService';
import { useAuth } from '../context/AuthContext';

const JoiningPage = () => {
  const navigate = useNavigate();
  const { login } = useAuth();

  // 'signup' shows the 4-step form, 'login' shows a simple returning-user form
  const [mode, setMode] = useState('signup');

  const [step, setStep] = useState(0);
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    confirmPassword: '',
    firstName: '',
    lastName: '',
    age: '',
    gender: '',
    height: '',
    weight: '',
    goal: '',
    activityLevel: '',
    profilePicture: null,
    profilePicturePreview: null,
  });

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [personalizationMessage, setPersonalizationMessage] = useState('');

  // Separate state for the login form — keeps it independent of the signup wizard
  const [loginData, setLoginData] = useState({ username: '', password: '' });
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  const steps = [
    { label: 'Account & Basic Info', fields: ['username', 'password', 'confirmPassword', 'firstName', 'lastName'] },
    { label: 'Physical Metrics', fields: ['age', 'height', 'weight', 'gender'] },
    { label: 'Goals', fields: ['goal', 'activityLevel'] },
    { label: 'Profile', fields: [] },
  ];

  // Generate personalization message based on form data
  useEffect(() => {
    if (formData.firstName && formData.goal) {
      const messages = {
        lose_fat: `Hey ${formData.firstName}! 🔥 Ready to burn fat and get lean? We'll personalize your training and nutrition for maximum results.`,
        build_muscle: `${formData.firstName}, let's build some muscle! 💪 Your workouts will be tailored for strength and hypertrophy.`,
        maintain: `${formData.firstName}, let's maintain that physique! 🎯 Balanced training and nutrition coming your way.`,
      };
      setPersonalizationMessage(messages[formData.goal] || '');
    }
  }, [formData.firstName, formData.goal]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    // Clear error for this field
    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: '',
      }));
    }
  };

  const handleProfilePictureChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData((prev) => ({
          ...prev,
          profilePicture: file,
          profilePicturePreview: reader.result,
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const validateStep = (currentStep) => {
    const newErrors = {};
    const fieldsToValidate = steps[currentStep].fields;

    fieldsToValidate.forEach((field) => {
      if (!formData[field]) {
        newErrors[field] = `${field.replace(/([A-Z])/g, ' $1').trim()} is required`;
      }
    });

    // Username validation
    if (formData.username && !/^[a-zA-Z0-9_]{3,20}$/.test(formData.username)) {
      newErrors.username = '3-20 characters, letters/numbers/underscores only';
    }

    // Password validation
    if (formData.password && formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }
    if (formData.confirmPassword && formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    // Age validation
    if (formData.age && (formData.age < 13 || formData.age > 120)) {
      newErrors.age = 'Age must be between 13 and 120';
    }

    // Height validation
    if (formData.height && (formData.height < 100 || formData.height > 250)) {
      newErrors.height = 'Height must be between 100 and 250 cm';
    }

    // Weight validation
    if (formData.weight && (formData.weight < 30 || formData.weight > 300)) {
      newErrors.weight = 'Weight must be between 30 and 300 kg';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep(step)) {
      if (step < steps.length - 1) {
        setStep(step + 1);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  };

  const handleBack = () => {
    if (step > 0) {
      setStep(step - 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSubmit = async () => {
    if (validateStep(step)) {
      setLoading(true);
      try {
        const submitData = new FormData();
        Object.keys(formData).forEach((key) => {
          if (key !== 'profilePicturePreview') {
            submitData.append(key, formData[key]);
          }
        });

        const data = await joinAccount(submitData);

        // Stores token/user + flips AuthContext.isAuthenticated to true
        login(data.token, data.user);

        // App.jsx's "/" route renders PostLoginHomePage once isAuthenticated
        // flips true, so push there for the welcome experience first
        navigate('/');
      } catch (error) {
        setErrors({
          submit: error.message || 'Something went wrong',
          ...(error.fieldErrors || {}),
        });
      } finally {
        setLoading(false);
      }
    }
  };

  // Returning user login — separate from the signup wizard's handleSubmit
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    if (!loginData.username || !loginData.password) {
      setLoginError('Please enter your username and password');
      return;
    }
    setLoginLoading(true);
    setLoginError('');
    try {
      const data = await loginAccount(loginData.username, loginData.password);
      login(data.token, data.user);
      navigate('/');
    } catch (error) {
      setLoginError(error.message || 'Login failed');
    } finally {
      setLoginLoading(false);
    }
  };

  // Calculate BMI for display
  const bmi =
    formData.height && formData.weight
      ? (formData.weight / ((formData.height / 100) ** 2)).toFixed(1)
      : null;

  const getBMICategory = (bmi) => {
    if (bmi < 18.5) return { category: 'Underweight', color: '#3B8BD4' };
    if (bmi < 25) return { category: 'Normal weight', color: '#8DE0A8' };
    if (bmi < 30) return { category: 'Overweight', color: '#F2A623' };
    return { category: 'Obese', color: '#E24B4A' };
  };

  const bmiInfo = bmi ? getBMICategory(parseFloat(bmi)) : null;

  return (
    <div className="joining-container">
      {/* Background gradient */}
      <div className="joining-bg"></div>

      {/* Main content */}
      <div className="joining-wrapper">
        {/* Left panel - Form */}
        <div className="joining-form-panel">
          {/* Header */}
          <div className="joining-header">
            <h1 className="joining-title">EvolveX</h1>
            <p className="joining-subtitle">Your Personal Fitness Revolution</p>
            {personalizationMessage && (
              <div className="personalization-message rv-up in">
                {personalizationMessage}
              </div>
            )}
          </div>

          {/* Sign Up / Log In toggle */}
          <div className="mode-toggle">
            <button
              type="button"
              className={`mode-toggle-btn ${mode === 'signup' ? 'active' : ''}`}
              onClick={() => setMode('signup')}
            >
              Sign Up
            </button>
            <button
              type="button"
              className={`mode-toggle-btn ${mode === 'login' ? 'active' : ''}`}
              onClick={() => setMode('login')}
            >
              Log In
            </button>
          </div>

          {mode === 'signup' && (
            <>
              {/* Progress indicator */}
              <div className="progress-container">
                <div className="progress-bar-bg">
                  <div
                    className="progress-bar-fill"
                    style={{ width: `${((step + 1) / steps.length) * 100}%` }}
                  ></div>
                </div>
                <div className="progress-steps">
                  {steps.map((s, i) => (
                    <div
                      key={i}
                      className={`progress-dot ${i === step ? 'active' : i < step ? 'completed' : ''
                        }`}
                    >
                      <span>{i + 1}</span>
                    </div>
                  ))}
                </div>
                <p className="progress-label">
                  {steps[step].label} — Step {step + 1} of {steps.length}
                </p>
              </div>

              {/* Form content */}
              <div className="joining-form-content">
                {/* Step 1: Account & Basic Info */}
                {step === 0 && (
                  <div className="form-step rv-up in">
                    <h2>Create your account</h2>
                    <p>Your username and password — you'll use these to log back in</p>

                    <div className="form-group">
                      <label>Username</label>
                      <input
                        type="text"
                        name="username"
                        value={formData.username}
                        onChange={handleInputChange}
                        placeholder="Choose a username"
                        className={errors.username ? 'error' : ''}
                        autoComplete="username"
                      />
                      {errors.username && (
                        <span className="error-text">{errors.username}</span>
                      )}
                    </div>

                    <div className="form-row">
                      <div className="form-group half">
                        <label>Password</label>
                        <input
                          type="password"
                          name="password"
                          value={formData.password}
                          onChange={handleInputChange}
                          placeholder="At least 6 characters"
                          className={errors.password ? 'error' : ''}
                          autoComplete="new-password"
                        />
                        {errors.password && (
                          <span className="error-text">{errors.password}</span>
                        )}
                      </div>

                      <div className="form-group half">
                        <label>Confirm Password</label>
                        <input
                          type="password"
                          name="confirmPassword"
                          value={formData.confirmPassword}
                          onChange={handleInputChange}
                          placeholder="Repeat password"
                          className={errors.confirmPassword ? 'error' : ''}
                          autoComplete="new-password"
                        />
                        {errors.confirmPassword && (
                          <span className="error-text">{errors.confirmPassword}</span>
                        )}
                      </div>
                    </div>

                    <div className="form-row">
                      <div className="form-group half">
                        <label>First Name</label>
                        <input
                          type="text"
                          name="firstName"
                          value={formData.firstName}
                          onChange={handleInputChange}
                          placeholder="Your first name"
                          className={errors.firstName ? 'error' : ''}
                        />
                        {errors.firstName && (
                          <span className="error-text">{errors.firstName}</span>
                        )}
                      </div>

                      <div className="form-group half">
                        <label>Last Name</label>
                        <input
                          type="text"
                          name="lastName"
                          value={formData.lastName}
                          onChange={handleInputChange}
                          placeholder="Your last name"
                          className={errors.lastName ? 'error' : ''}
                        />
                        {errors.lastName && (
                          <span className="error-text">{errors.lastName}</span>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Step 2: Physical Metrics */}
                {step === 1 && (
                  <div className="form-step rv-up in">
                    <h2>Your Physical Metrics</h2>
                    <p>These help us tailor your training program</p>

                    <div className="form-row">
                      <div className="form-group half">
                        <label>Age (years)</label>
                        <input
                          type="number"
                          name="age"
                          value={formData.age}
                          onChange={handleInputChange}
                          placeholder="e.g., 25"
                          className={errors.age ? 'error' : ''}
                        />
                        {errors.age && (
                          <span className="error-text">{errors.age}</span>
                        )}
                      </div>

                      <div className="form-group half">
                        <label>Gender</label>
                        <select
                          name="gender"
                          value={formData.gender}
                          onChange={handleInputChange}
                          className={errors.gender ? 'error' : ''}
                        >
                          <option value="">Select gender</option>
                          <option value="male">Male</option>
                          <option value="female">Female</option>
                          <option value="other">Other</option>
                        </select>
                        {errors.gender && (
                          <span className="error-text">{errors.gender}</span>
                        )}
                      </div>
                    </div>

                    <div className="form-row">
                      <div className="form-group half">
                        <label>Height (cm)</label>
                        <input
                          type="number"
                          name="height"
                          value={formData.height}
                          onChange={handleInputChange}
                          placeholder="e.g., 175"
                          className={errors.height ? 'error' : ''}
                        />
                        {errors.height && (
                          <span className="error-text">{errors.height}</span>
                        )}
                      </div>

                      <div className="form-group half">
                        <label>Weight (kg)</label>
                        <input
                          type="number"
                          name="weight"
                          value={formData.weight}
                          onChange={handleInputChange}
                          placeholder="e.g., 80"
                          className={errors.weight ? 'error' : ''}
                        />
                        {errors.weight && (
                          <span className="error-text">{errors.weight}</span>
                        )}
                      </div>
                    </div>

                    {/* BMI Display */}
                    {bmiInfo && (
                      <div className="bmi-card" style={{ borderLeftColor: bmiInfo.color }}>
                        <div className="bmi-value">{bmi}</div>
                        <div className="bmi-label">BMI</div>
                        <div className="bmi-category" style={{ color: bmiInfo.color }}>
                          {bmiInfo.category}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Step 3: Goals */}
                {step === 2 && (
                  <div className="form-step rv-up in">
                    <h2>What's Your Goal?</h2>
                    <p>We'll customize everything based on your objectives</p>

                    <div className="form-group">
                      <label>Fitness Goal</label>
                      <div className="goal-options">
                        <div
                          className={`goal-option ${formData.goal === 'lose_fat' ? 'selected' : ''
                            }`}
                          onClick={() =>
                            handleInputChange({
                              target: { name: 'goal', value: 'lose_fat' },
                            })
                          }
                        >
                          <div className="goal-icon">🔥</div>
                          <div className="goal-name">Lose Fat</div>
                          <div className="goal-desc">Get lean & defined</div>
                        </div>

                        <div
                          className={`goal-option ${formData.goal === 'build_muscle' ? 'selected' : ''
                            }`}
                          onClick={() =>
                            handleInputChange({
                              target: { name: 'goal', value: 'build_muscle' },
                            })
                          }
                        >
                          <div className="goal-icon">💪</div>
                          <div className="goal-name">Build Muscle</div>
                          <div className="goal-desc">Gain size & strength</div>
                        </div>

                        <div
                          className={`goal-option ${formData.goal === 'maintain' ? 'selected' : ''
                            }`}
                          onClick={() =>
                            handleInputChange({
                              target: { name: 'goal', value: 'maintain' },
                            })
                          }
                        >
                          <div className="goal-icon">⚡</div>
                          <div className="goal-name">Maintain</div>
                          <div className="goal-desc">Stay fit & healthy</div>
                        </div>
                      </div>
                      {errors.goal && (
                        <span className="error-text">{errors.goal}</span>
                      )}
                    </div>

                    <div className="form-group">
                      <label>Activity Level</label>
                      <select
                        name="activityLevel"
                        value={formData.activityLevel}
                        onChange={handleInputChange}
                        className={errors.activityLevel ? 'error' : ''}
                      >
                        <option value="">Select activity level</option>
                        <option value="beginner">Beginner - New to fitness</option>
                        <option value="intermediate">
                          Intermediate - Training 2-3x/week
                        </option>
                        <option value="advanced">
                          Advanced - Training 4+ x/week
                        </option>
                      </select>
                      {errors.activityLevel && (
                        <span className="error-text">{errors.activityLevel}</span>
                      )}
                    </div>
                  </div>
                )}

                {/* Step 4: Profile Picture */}
                {step === 3 && (
                  <div className="form-step rv-up in">
                    <h2>Complete Your Profile</h2>
                    <p>Add a profile picture to personalize your account</p>

                    <div className="profile-picture-upload">
                      <input
                        type="file"
                        id="profilePictureInput"
                        onChange={handleProfilePictureChange}
                        accept="image/*"
                        className="hidden-input"
                      />

                      {formData.profilePicturePreview ? (
                        <div className="profile-picture-preview">
                          <img
                            src={formData.profilePicturePreview}
                            alt="Profile"
                          />
                          <button
                            type="button"
                            className="change-picture-btn"
                            onClick={() =>
                              document.getElementById('profilePictureInput').click()
                            }
                          >
                            Change Photo
                          </button>
                        </div>
                      ) : (
                        <div
                          className="profile-picture-placeholder"
                          onClick={() =>
                            document.getElementById('profilePictureInput').click()
                          }
                        >
                          <div className="upload-icon">📸</div>
                          <p>Click to upload photo</p>
                          <small>or drag and drop</small>
                        </div>
                      )}
                    </div>

                    {/* Summary */}
                    <div className="summary-card">
                      <h3>Your Profile Summary</h3>
                      <div className="summary-grid">
                        <div className="summary-item">
                          <span className="label">Name</span>
                          <span className="value">
                            {formData.firstName} {formData.lastName}
                          </span>
                        </div>
                        <div className="summary-item">
                          <span className="label">Age</span>
                          <span className="value">{formData.age} years</span>
                        </div>
                        <div className="summary-item">
                          <span className="label">Height</span>
                          <span className="value">{formData.height} cm</span>
                        </div>
                        <div className="summary-item">
                          <span className="label">Weight</span>
                          <span className="value">{formData.weight} kg</span>
                        </div>
                        <div className="summary-item">
                          <span className="label">Goal</span>
                          <span className="value">
                            {formData.goal
                              .replace(/_/g, ' ')
                              .replace(/\b\w/g, (l) => l.toUpperCase())}
                          </span>
                        </div>
                        <div className="summary-item">
                          <span className="label">Level</span>
                          <span className="value">
                            {formData.activityLevel.charAt(0).toUpperCase() +
                              formData.activityLevel.slice(1)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Error message */}
                {errors.submit && (
                  <div className="error-banner">
                    <strong>Error:</strong> {errors.submit}
                  </div>
                )}
              </div>

              {/* Navigation buttons */}
              <div className="joining-actions">
                <button
                  className="btn btn-secondary"
                  onClick={handleBack}
                  disabled={step === 0}
                >
                  Back
                </button>

                {step < steps.length - 1 ? (
                  <button className="btn btn-primary" onClick={handleNext}>
                    Next
                  </button>
                ) : (
                  <button
                    className="btn btn-primary"
                    onClick={handleSubmit}
                    disabled={loading}
                  >
                    {loading ? 'Creating Account...' : 'Start Your Journey'}
                  </button>
                )}
              </div>
            </>
          )}

          {mode === 'login' && (
            <form className="login-form-block" onSubmit={handleLoginSubmit}>
              <h2 style={{ marginBottom: 8 }}>Welcome back</h2>
              <p style={{ marginBottom: 24 }}>Log in to see your personalized dashboard</p>

              <div className="form-group">
                <label>Username</label>
                <input
                  type="text"
                  value={loginData.username}
                  onChange={(e) => setLoginData((p) => ({ ...p, username: e.target.value }))}
                  placeholder="Your username"
                  autoComplete="username"
                />
              </div>

              <div className="form-group">
                <label>Password</label>
                <input
                  type="password"
                  value={loginData.password}
                  onChange={(e) => setLoginData((p) => ({ ...p, password: e.target.value }))}
                  placeholder="Your password"
                  autoComplete="current-password"
                />
              </div>

              {loginError && <div className="error-text" style={{ marginBottom: 12 }}>{loginError}</div>}

              <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loginLoading}>
                {loginLoading ? 'Logging in...' : 'Log In'}
              </button>
            </form>
          )}

          {/* Sign up / Log in switch link */}
          <p className="joining-login-link">
            {mode === 'signup' ? (
              <>
                Already have an account?{' '}
                <a onClick={() => setMode('login')} style={{ cursor: 'pointer' }}>Sign in here</a>
              </>
            ) : (
              <>
                New here?{' '}
                <a onClick={() => setMode('signup')} style={{ cursor: 'pointer' }}>Create an account</a>
              </>
            )}
          </p>
        </div>

        {/* Right panel - Video showcase, minimal — footage only, no text overlay.
            The Ken Burns slow zoom (in CSS) is the micro-interaction here,
            not text. */}
        <div className="joining-visual-panel">
          <video
            className="joining-video"
            autoPlay
            muted
            loop
            playsInline
            poster="/images/marketing/joining-poster.jpg"
          >
            {/* Drop your video file at frontend/public/videos/joining-showcase.mp4 */}
            <source src="/videos/joining-showcase.mp4" type="video/mp4" />
          </video>
          <div className="joining-video-scrim" />
        </div>
      </div>
    </div>
  );
};

export default JoiningPage;
