import { useState, useEffect } from 'react';
import { getUserProfileFromDB, saveUserProfileToDB } from '../db';

interface UserProfileProps {
  userId: string;
  onSignOut: () => void;
}

interface UserData {
  name: string;
  email: string;
  phone: string;
  address: string;
  dob: string;
  gender: string;
  nickname: string;
  profession: string;
  experience: string;
  goal: string;
  profilePhoto: string;
}

export default function UserProfile({ userId, onSignOut }: UserProfileProps) {
  const [userData, setUserData] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  useEffect(() => {
    loadUserProfile();
  }, [userId]);

  const loadUserProfile = async () => {
    try {
      setError(null);
      // Try loading from IndexedDB first
      const cachedProfile = await getUserProfileFromDB(userId);
      if (cachedProfile) {
        setUserData(cachedProfile);
        setLoading(false);
      }

      const response = await fetch(`/api/users/profile/${userId}`);
      if (response.ok) {
        const data = await response.json();
        setUserData(data);
        // Update IndexedDB with fresh data
        await saveUserProfileToDB(data);
      } else {
        const errData = await response.json();
        if (!cachedProfile) {
           setError(errData.error || errData.message || 'Failed to load profile');
        }
      }
    } catch (error: any) {
      console.error('Error loading user profile:', error);
      if (!userData) {
        setError(error.message || 'Network error');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLogoutClick = () => {
    setShowLogoutConfirm(true);
  };

  const handleLogoutConfirm = () => {
    setShowLogoutConfirm(false);
    onSignOut();
  };

  const handleLogoutCancel = () => {
    setShowLogoutConfirm(false);
  };

  if (loading) {
    return (
      <section className="tab-content active">
        <div className="loading">
          <i className="fas fa-spinner fa-spin"></i>
          <p>Loading profile...</p>
        </div>
      </section>
    );
  }

  if (!userData) {
    return (
      <section className="tab-content active">
        <div className="empty-state">
          <i className="fas fa-user-times"></i>
          <p>Unable to load user profile</p>
          {error && (
            <div style={{ marginTop: '1rem', color: 'var(--color-danger)', maxWidth: '400px', textAlign: 'center' }}>
              <p style={{ fontWeight: 'bold', marginBottom: '0.5rem' }}>Error Details:</p>
              <code>{error}</code>
              {error.includes('Could not find the table') && (
                <p style={{ marginTop: '1rem', fontSize: '0.9rem' }}>
                  The database table is missing. Please run the provided SQL script in Supabase.
                </p>
              )}
            </div>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="tab-content active" id="profile">
      <div className="section-header">
        <h1>
          <i className="fas fa-user-circle"></i>
          Account Settings
        </h1>
      </div>

      <div className="profile-container">
        <div className="profile-card">
          <div className="profile-avatar">
            {userData.profilePhoto || '👤'}
          </div>
          <h2>{userData.name}</h2>
          {userData.nickname && <p className="profile-nickname">"{userData.nickname}"</p>}
          <p className="profile-email">{userData.email}</p>
        </div>

        <div className="profile-details-card">
          <h3>
            <i className="fas fa-info-circle"></i>
            Personal Information
          </h3>
          <div className="profile-details-grid">
            <div className="profile-detail-item">
              <label>
                <i className="fas fa-user"></i>
                Full Name
              </label>
              <span>{userData.name}</span>
            </div>
            <div className="profile-detail-item">
              <label>
                <i className="fas fa-envelope"></i>
                Email Address
              </label>
              <span>{userData.email}</span>
            </div>
            <div className="profile-detail-item">
              <label>
                <i className="fas fa-phone"></i>
                Phone Number
              </label>
              <span>{userData.phone || 'Not provided'}</span>
            </div>
            <div className="profile-detail-item">
              <label>
                <i className="fas fa-calendar"></i>
                Date of Birth
              </label>
              <span>{userData.dob ? new Date(userData.dob).toLocaleDateString() : 'Not provided'}</span>
            </div>
            <div className="profile-detail-item">
              <label>
                <i className="fas fa-venus-mars"></i>
                Gender
              </label>
              <span>{userData.gender ? userData.gender.charAt(0).toUpperCase() + userData.gender.slice(1).replace('-', ' ') : 'Not provided'}</span>
            </div>
            <div className="profile-detail-item full-width">
              <label>
                <i className="fas fa-home"></i>
                Address
              </label>
              <span>{userData.address || 'Not provided'}</span>
            </div>
            {userData.profession && (
              <div className="profile-detail-item">
                <label>
                  <i className="fas fa-briefcase"></i>
                  Profession
                </label>
                <span>{userData.profession}</span>
              </div>
            )}
            {userData.experience && (
              <div className="profile-detail-item">
                <label>
                  <i className="fas fa-chart-line"></i>
                  Experience Level
                </label>
                <span>{userData.experience}</span>
              </div>
            )}
            {userData.goal && (
              <div className="profile-detail-item full-width">
                <label>
                  <i className="fas fa-bullseye"></i>
                  Investment Goal
                </label>
                <span>{userData.goal}</span>
              </div>
            )}
          </div>
        </div>

        <div className="profile-actions-card">
          <button className="logout-btn" onClick={handleLogoutClick}>
            <i className="fas fa-sign-out-alt"></i>
            Log Out
          </button>
        </div>
      </div>

      {showLogoutConfirm && (
        <div className="modal active">
          <div className="modal-content">
            <div className="modal-header">
              <h2>
                <i className="fas fa-sign-out-alt"></i>
                Confirm Logout
              </h2>
            </div>
            <div className="modal-body">
              <p style={{ textAlign: 'center', fontSize: '1.1rem', marginBottom: '1.5rem' }}>
                Are you sure you want to log out?
              </p>
            </div>
            <div className="form-actions">
              <button className="btn-secondary" onClick={handleLogoutCancel}>
                <i className="fas fa-times"></i>
                Cancel
              </button>
              <button className="btn-primary" onClick={handleLogoutConfirm}>
                <i className="fas fa-check"></i>
                Yes, Log Out
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
