import { useState } from 'react';
import { auth } from '../firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { saveUserProfileToDB } from '../db';

interface AuthPageProps {
  onAuthSuccess?: () => void;
}

const PROFILE_AVATARS = [
  '👤', '🧑', '👨', '👩', '🧔', '👱', '👨‍💼', '👩‍💼', '👨‍🎓', '👩‍🎓', '👨‍💻', '👩‍💻'
];

export default function AuthPage({ onAuthSuccess }: AuthPageProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState('');
  const [nickname, setNickname] = useState('');
  const [profession, setProfession] = useState('');
  const [experience, setExperience] = useState('');
  const [goal, setGoal] = useState('');
  const [profilePhoto, setProfilePhoto] = useState(PROFILE_AVATARS[0]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleStep1Submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'signup') {
      setStep(2);
    } else {
      await handleLogin();
    }
  };

  const handleLogin = async () => {
    setError('');
    setLoading(true);

    try {
      if (!auth) throw new Error('Authentication is not configured.');
      await signInWithEmailAndPassword(auth, email, password);
      onAuthSuccess?.();
    } catch (err: any) {
      setError(err?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleStep2Submit = (e: React.FormEvent) => {
    e.preventDefault();
    setStep(3);
  };

  const handleStep3Submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (!auth) throw new Error('Authentication is not configured.');

      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      
      const profileData = {
        uid: userCredential.user.uid,
        email,
        name,
        phone,
        address,
        dob,
        gender,
        nickname,
        profession,
        experience,
        goal,
        profilePhoto,
      };

      // Save user profile to backend
      const response = await fetch('/api/users/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profileData),
      });

      if (!response.ok) {
        throw new Error('Failed to save user profile');
      }

      // Save to IndexedDB
      await saveUserProfileToDB(profileData);

      onAuthSuccess?.();
    } catch (err: any) {
      setError(err?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <img src="/logo.svg" alt="CoinEquityX" className="auth-logo" />
          <h1>{mode === 'login' ? 'Welcome back' : 'Create account'}</h1>
          <p>
            {mode === 'login' 
              ? 'Sign in with email and password to continue' 
              : step === 1 
                ? 'Step 1 of 3: Account Setup' 
                : step === 2
                  ? 'Step 2 of 3: Personal Information'
                  : 'Step 3 of 3: Personalization'}
          </p>
        </div>

        {mode === 'login' || step === 1 ? (
          <form className="auth-form" onSubmit={handleStep1Submit}>
            {mode === 'signup' && (
              <div className="form-group">
                <label htmlFor="authName">
                  <i className="fas fa-user"></i>
                  Full Name
                </label>
                <input
                  id="authName"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  placeholder="John Doe"
                />
              </div>
            )}
            <div className="form-group">
              <label htmlFor="authEmail">
                <i className="fas fa-envelope"></i>
                Email
              </label>
              <input
                id="authEmail"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="you@example.com"
              />
            </div>
            <div className="form-group">
              <label htmlFor="authPassword">
                <i className="fas fa-lock"></i>
                Password
              </label>
              <input
                id="authPassword"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="••••••••"
                minLength={6}
              />
            </div>

            {error && <div className="auth-error">{error}</div>}

            <button className="btn-primary auth-submit" type="submit" disabled={loading}>
              <i className={`fas fa-${mode === 'login' ? 'sign-in-alt' : 'arrow-right'}`}></i>
              {loading ? 'Working...' : mode === 'login' ? 'Log In' : 'Next'}
            </button>
          </form>
        ) : step === 2 ? (
          <form className="auth-form" onSubmit={handleStep2Submit}>
            <div className="form-group">
              <label htmlFor="authPhone">
                <i className="fas fa-phone"></i>
                Phone Number
              </label>
              <input
                id="authPhone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
                placeholder="+1 234 567 8900"
              />
            </div>
            <div className="form-group">
              <label htmlFor="authAddress">
                <i className="fas fa-home"></i>
                Address
              </label>
              <input
                id="authAddress"
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                required
                placeholder="123 Main St, City, State, ZIP"
              />
            </div>
            <div className="form-group">
              <label htmlFor="authDob">
                <i className="fas fa-calendar"></i>
                Date of Birth
              </label>
              <input
                id="authDob"
                type="date"
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="authGender">
                <i className="fas fa-venus-mars"></i>
                Gender
              </label>
              <select
                id="authGender"
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                required
                className="gender-select"
              >
                <option value="">Select your gender</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="non-binary">Non-Binary</option>
                <option value="prefer-not-to-say">Prefer not to say</option>
              </select>
            </div>

            {error && <div className="auth-error">{error}</div>}

            <div className="form-actions">
              <button 
                className="btn-secondary" 
                type="button" 
                onClick={() => setStep(1)}
                disabled={loading}
              >
                <i className="fas fa-arrow-left"></i>
                Back
              </button>
              <button className="btn-primary auth-submit" type="submit" disabled={loading}>
                <i className="fas fa-arrow-right"></i>
                Next
              </button>
            </div>
          </form>
        ) : (
          <form className="auth-form" onSubmit={handleStep3Submit}>
            <div className="form-group">
              <label htmlFor="authNickname">
                <i className="fas fa-tag"></i>
                Nickname
              </label>
              <input
                id="authNickname"
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                required
                placeholder="Enter your nickname"
              />
            </div>

            <div className="form-group">
              <label htmlFor="authProfession">
                <i className="fas fa-briefcase"></i>
                Profession
              </label>
              <select
                id="authProfession"
                value={profession}
                onChange={(e) => setProfession(e.target.value)}
                required
              >
                <option value="">Select your profession</option>
                <option value="student">Student</option>
                <option value="software-engineer">Software Engineer</option>
                <option value="business-owner">Business Owner</option>
                <option value="trader">Professional Trader</option>
                <option value="investor">Investor</option>
                <option value="analyst">Financial Analyst</option>
                <option value="consultant">Consultant</option>
                <option value="entrepreneur">Entrepreneur</option>
                <option value="freelancer">Freelancer</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="authExperience">
                <i className="fas fa-chart-line"></i>
                Experience in Crypto
              </label>
              <select
                id="authExperience"
                value={experience}
                onChange={(e) => setExperience(e.target.value)}
                required
              >
                <option value="">Select your experience level</option>
                <option value="beginner">Beginner (Less than 1 year)</option>
                <option value="intermediate">Intermediate (1-3 years)</option>
                <option value="advanced">Advanced (3-5 years)</option>
                <option value="expert">Expert (5+ years)</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="authGoal">
                <i className="fas fa-bullseye"></i>
                Investment Goal
              </label>
              <select
                id="authGoal"
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                required
              >
                <option value="">Select your goal</option>
                <option value="long-term-wealth">Long-term Wealth Building</option>
                <option value="short-term-gains">Short-term Trading Gains</option>
                <option value="passive-income">Passive Income Generation</option>
                <option value="portfolio-diversification">Portfolio Diversification</option>
                <option value="learning">Learning & Exploration</option>
                <option value="speculation">Speculation</option>
              </select>
            </div>

            <div className="form-group">
              <label>
                <i className="fas fa-user-circle"></i>
                Choose Profile Avatar
              </label>
              <div className="avatar-selector">
                {PROFILE_AVATARS.map((avatar) => (
                  <button
                    key={avatar}
                    type="button"
                    className={`avatar-option ${profilePhoto === avatar ? 'selected' : ''}`}
                    onClick={() => setProfilePhoto(avatar)}
                  >
                    {avatar}
                  </button>
                ))}
              </div>
            </div>

            {error && <div className="auth-error">{error}</div>}

            <div className="form-actions">
              <button 
                className="btn-secondary" 
                type="button" 
                onClick={() => setStep(2)}
                disabled={loading}
              >
                <i className="fas fa-arrow-left"></i>
                Back
              </button>
              <button className="btn-primary auth-submit" type="submit" disabled={loading}>
                <i className="fas fa-check"></i>
                {loading ? 'Creating Account...' : 'Complete Registration'}
              </button>
            </div>
          </form>
        )}

        {step === 1 && (
          <div className="auth-footer">
            {mode === 'login' ? (
              <>
                <span>New here?</span>
                <button className="link-btn" onClick={() => { setMode('signup'); setStep(1); }} type="button">
                  Create an account
                </button>
              </>
            ) : (
              <>
                <span>Already have an account?</span>
                <button className="link-btn" onClick={() => { setMode('login'); setStep(1); }} type="button">
                  Log in instead
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
