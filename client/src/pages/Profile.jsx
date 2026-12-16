import { useEffect, useState } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import './Profile.css';

const getErrorMessage = (error, fallback) =>
  error.response?.data?.message || error.message || fallback;

const getInitials = (name) => {
  const words = name?.trim().split(/\s+/).filter(Boolean) || [];

  if (words.length > 1) {
    return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();
  }

  return words[0]?.[0]?.toUpperCase() || '?';
};

function Profile() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(user || null);
  const [isLoading, setIsLoading] = useState(true);
  const [pageError, setPageError] = useState('');

  useEffect(() => {
    let isCurrent = true;

    const loadProfile = async () => {
      setIsLoading(true);
      setPageError('');

      try {
        const response = await api.get('/auth/me');
        const freshUser = response.data?.data;

        if (
          !freshUser ||
          typeof freshUser.name !== 'string' ||
          typeof freshUser.email !== 'string' ||
          typeof freshUser.role !== 'string'
        ) {
          throw new Error('The server returned an invalid profile response.');
        }

        if (isCurrent) {
          setProfile(freshUser);
        }
      } catch (error) {
        if (isCurrent) {
          setPageError(
            getErrorMessage(error, 'Unable to load your profile details.')
          );
          setProfile(user || null);
        }
      } finally {
        if (isCurrent) {
          setIsLoading(false);
        }
      }
    };

    loadProfile();

    return () => {
      isCurrent = false;
    };
  }, [user]);

  const roleLabel = profile?.role
    ? `${profile.role[0].toUpperCase()}${profile.role.slice(1)}`
    : 'User';
  const roleClass =
    profile?.role === 'admin'
      ? 'profile-role--admin'
      : 'profile-role--staff';

  if (isLoading) {
    return (
      <div className="container profile-page mt-4 mb-5">
        <div
          className="d-flex justify-content-center align-items-center gap-2 py-5 text-secondary"
          role="status"
        >
          <span className="spinner-border" aria-hidden="true" />
          <span>Loading profile...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="container profile-page mt-4 mb-5">
      <div className="mb-4">
        <p className="profile-eyebrow text-uppercase small fw-semibold mb-2">
          Account
        </p>
        <h1 className="h3 fw-bold text-dark mb-1">My Profile</h1>
        <p className="text-secondary mb-0">
          View your account information and access status.
        </p>
      </div>

      {pageError && (
        <div className="alert alert-danger" role="alert">
          {pageError}
          {profile && (
            <span className="d-block small mt-1">
              Showing the account details saved for your current session.
            </span>
          )}
        </div>
      )}

      {profile ? (
        <section
          className="custom-card profile-card p-3 p-md-4 p-lg-5"
          aria-labelledby="profile-name"
        >
          <header className="profile-header">
            <div className="profile-avatar" aria-hidden="true">
              {getInitials(profile.name)}
            </div>
            <div className="profile-header-details">
              <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
                <h2 className="h4 fw-bold text-dark mb-0" id="profile-name">
                  {profile.name}
                </h2>
                <span className={`profile-role-badge ${roleClass}`}>
                  {roleLabel}
                </span>
                <span className="profile-status-badge">
                  <i className="bi bi-check-circle-fill" aria-hidden="true" />
                  Active
                </span>
              </div>
              <p className="text-secondary mb-0">{profile.email}</p>
            </div>
          </header>

          <div className="profile-divider" />

          <div className="profile-details">
            <div className="d-flex justify-content-between align-items-center gap-3 profile-detail-row">
              <span className="profile-detail-label">Name</span>
              <span className="profile-detail-value">{profile.name}</span>
            </div>
            <div className="d-flex justify-content-between align-items-center gap-3 profile-detail-row">
              <span className="profile-detail-label">Email</span>
              <span className="profile-detail-value profile-email-value">
                {profile.email}
              </span>
            </div>
            <div className="d-flex justify-content-between align-items-center gap-3 profile-detail-row">
              <span className="profile-detail-label">Role</span>
              <span className="profile-detail-value">{roleLabel}</span>
            </div>
            <div className="d-flex justify-content-between align-items-center gap-3 profile-detail-row">
              <span className="profile-detail-label">Account Status</span>
              <span className="profile-detail-value profile-active-value">
                <i className="bi bi-check-circle-fill me-2" aria-hidden="true" />
                Active
              </span>
            </div>
          </div>

          <p className="profile-admin-note small text-secondary mb-0">
            <i className="bi bi-info-circle me-2" aria-hidden="true" />
            Account details are managed by the Admin.
          </p>
        </section>
      ) : (
        !pageError && (
          <div className="alert alert-danger" role="alert">
            Profile details are unavailable.
          </div>
        )
      )}
    </div>
  );
}

export default Profile;
