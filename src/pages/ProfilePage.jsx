import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import Header from '../components/Header';
import BadgeArtwork from '../components/BadgeArtwork';
import {
  getCurrentUser,
  saveUserProfile,
  getInitials,
  isApprovedAvatarUrl,
  PRESET_AVATARS
} from '../services/userProfileService';
import {
  calculateBadgeProgress,
  loadBadgeAchievements,
  mergeBadgesWithAchievements
} from '../services/badgeService';
import { useTravel } from '../context/TravelContext';
import './ProfilePage.css';

const ALLOWED_AVATAR_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const MAX_COMPRESSED_DATA_URL_LENGTH = 220000;
const AVATAR_MAX_DIMENSION = 256;

function formatUnlockDate(value) {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ''
    : new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
}

function compressAvatarImage(file, activeReaderRef) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    if (activeReaderRef) activeReaderRef.current = reader;

    reader.onload = () => {
      if (activeReaderRef?.current === reader) activeReaderRef.current = null;
      const dataUrl = String(reader.result || '');
      const img = new Image();
      img.onload = () => {
        try {
          const width = img.naturalWidth || img.width;
          const height = img.naturalHeight || img.height;
          if (!width || !height) {
            reject(new Error('Image dimensions could not be read.'));
            return;
          }
          const scale = Math.min(1, AVATAR_MAX_DIMENSION / Math.max(width, height));
          const targetW = Math.max(1, Math.round(width * scale));
          const targetH = Math.max(1, Math.round(height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = targetW;
          canvas.height = targetH;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('Image compression is unavailable in this browser. Please try another file.'));
            return;
          }
          ctx.drawImage(img, 0, 0, targetW, targetH);

          let compressed = canvas.toDataURL('image/webp', 0.85);
          if (!compressed.startsWith('data:image/webp;base64,')) {
            compressed = canvas.toDataURL('image/jpeg', 0.84);
          }
          if (compressed.length > MAX_COMPRESSED_DATA_URL_LENGTH) {
            compressed = compressed.startsWith('data:image/webp;base64,')
              ? canvas.toDataURL('image/webp', 0.65)
              : canvas.toDataURL('image/jpeg', 0.65);
          }
          if (!/^data:image\/(webp|jpeg);base64,[A-Za-z0-9+/=]+$/i.test(compressed)) {
            reject(new Error('Could not encode processed image. Please try another photo.'));
            return;
          }
          if (compressed.length > MAX_COMPRESSED_DATA_URL_LENGTH) {
            reject(new Error('Image remains too large after compression. Please choose a smaller photo.'));
            return;
          }
          resolve(compressed);
        } catch {
          reject(new Error('Could not process the selected image.'));
        }
      };
      img.onerror = () => reject(new Error('Invalid or corrupted image file. Please choose another JPEG, PNG, or WEBP image.'));
      img.src = dataUrl;
    };
    reader.onabort = () => {
      if (activeReaderRef?.current === reader) activeReaderRef.current = null;
      reject(new Error('UPLOAD_CANCELLED'));
    };
    reader.onerror = () => {
      if (activeReaderRef?.current === reader) activeReaderRef.current = null;
      reject(new Error('Failed to read image file. Please try another.'));
    };
    reader.readAsDataURL(file);
  });
}

export default function ProfilePage() {
  const { showToast, bookings, wishlist, badges: contextBadges } = useTravel();

  // Active User Profile State
  const [user, setUser] = useState(() => getCurrentUser());

  // Modals state
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [isAvatarModalOpen, setIsAvatarModalOpen] = useState(false);
  const [isBadgesModalOpen, setIsBadgesModalOpen] = useState(false);

  // Edit Form Fields State
  const [editForm, setEditForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    location: user?.location || '',
    tagline: user?.tagline || '',
    preferredSeat: user?.preferredSeat || 'Window Seat',
    preferredClass: user?.preferredClass || 'Economy',
    currency: user?.currency || 'INR (₹)',
    language: user?.language || 'English'
  });

  // Avatar Selection State
  const [selectedAvatarUrl, setSelectedAvatarUrl] = useState(user?.avatar || '');
  const [avatarCategoryTab, setAvatarCategoryTab] = useState('illustrations');
  const [avatarUploadError, setAvatarUploadError] = useState('');
  const [avatarLoadError, setAvatarLoadError] = useState(false);
  const [isProcessingAvatar, setIsProcessingAvatar] = useState(false);
  const fileInputRef = useRef(null);
  const activeReaderRef = useRef(null);
  const uploadRequestIdRef = useRef(0);

  // Account-specific persisted badge achievements
  const [achievements, setAchievements] = useState(() => {
    try {
      return loadBadgeAchievements();
    } catch {
      return {};
    }
  });

  // Sync profile when custom event or user logs in/out
  const refreshProfile = () => {
    const updated = getCurrentUser();
    setUser(updated);
    setEditForm({
      name: updated?.name || '',
      phone: updated?.phone || '',
      location: updated?.location || '',
      tagline: updated?.tagline || '',
      preferredSeat: updated?.preferredSeat || 'Window Seat',
      preferredClass: updated?.preferredClass || 'Economy',
      currency: updated?.currency || 'INR (₹)',
      language: updated?.language || 'English'
    });
    setSelectedAvatarUrl(updated?.avatar || '');
    setAvatarLoadError(false);
    try {
      setAchievements(loadBadgeAchievements());
    } catch {
      setAchievements({});
    }
  };

  useEffect(() => {
    refreshProfile();
    window.addEventListener('travio_profile_updated', refreshProfile);
    window.addEventListener('storage', refreshProfile);
    return () => {
      window.removeEventListener('travio_profile_updated', refreshProfile);
      window.removeEventListener('storage', refreshProfile);
    };
  }, []);

  // Keep achievements synchronized whenever travel data or live badges update
  useEffect(() => {
    const syncAchievements = () => {
      try {
        setAchievements(loadBadgeAchievements());
      } catch {
        setAchievements({});
      }
    };
    syncAchievements();
    window.addEventListener('travio_data_changed', syncAchievements);
    return () => window.removeEventListener('travio_data_changed', syncAchievements);
  }, [contextBadges, user?.email]);

  useEffect(() => {
    setAvatarLoadError(false);
  }, [user?.avatar]);

  const closeAvatarModal = useCallback(() => {
    uploadRequestIdRef.current += 1;
    if (activeReaderRef.current && activeReaderRef.current.readyState === FileReader.LOADING) {
      activeReaderRef.current.abort();
    }
    activeReaderRef.current = null;
    setIsProcessingAvatar(false);
    setAvatarUploadError('');
    setSelectedAvatarUrl(user?.avatar || '');
    setIsAvatarModalOpen(false);
  }, [user?.avatar]);

  useEffect(() => {
    if (!isAvatarModalOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') closeAvatarModal();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isAvatarModalOpen, closeAvatarModal]);

  useEffect(() => () => {
    uploadRequestIdRef.current += 1;
    if (activeReaderRef.current && activeReaderRef.current.readyState === FileReader.LOADING) {
      activeReaderRef.current.abort();
    }
  }, []);

  // Single source of truth for all 10 badges
  const allBadges = useMemo(() => {
    const base = Array.isArray(contextBadges) && contextBadges.length > 0
      ? contextBadges
      : calculateBadgeProgress(wishlist, bookings);
    return mergeBadgesWithAchievements(base, achievements);
  }, [contextBadges, wishlist, bookings, achievements]);

  const earnedBadges = useMemo(() => (
    allBadges
      .filter((badge) => badge.unlocked)
      .sort((a, b) => {
        const timeA = a.unlockedAt ? new Date(a.unlockedAt).getTime() : 0;
        const timeB = b.unlockedAt ? new Date(b.unlockedAt).getTime() : 0;
        return timeB - timeA;
      })
  ), [allBadges]);

  const profileHighlightBadges = useMemo(() => earnedBadges.slice(0, 5), [earnedBadges]);

  // Compute account-scoped stats with zero hardcoded demo fallbacks
  const normalizedEmail = String(user?.email || '').trim().toLowerCase();
  const userBookings = (bookings || []).filter((b) => {
    if (!b || b.demoRecord) return false;
    const owner = String(b.ownerEmail || b.userEmail || b.user?.email || b.passenger?.email || b.email || '').trim().toLowerCase();
    return Boolean(owner && normalizedEmail && owner === normalizedEmail);
  });
  const userVisited = (wishlist || []).filter((w) => {
    if (!w || w.demoRecord) return false;
    const owner = String(w.ownerEmail || w.userEmail || w.email || '').trim().toLowerCase();
    return Boolean(owner && normalizedEmail && owner === normalizedEmail && w.status === 'visited');
  });

  const tripsCount = userBookings.length;
  const destinationsCount = userVisited.length;
  const badgesCount = earnedBadges.length;

  // Reset edit form when closing/cancelling
  const handleCancelEdit = () => {
    setEditForm({
      name: user?.name || '',
      phone: user?.phone || '',
      location: user?.location || '',
      tagline: user?.tagline || '',
      preferredSeat: user?.preferredSeat || 'Window Seat',
      preferredClass: user?.preferredClass || 'Economy',
      currency: user?.currency || 'INR (₹)',
      language: user?.language || 'English'
    });
    setIsEditProfileOpen(false);
  };

  // Handle Edit Profile Save
  const handleSaveProfile = (e) => {
    e.preventDefault();
    if (!editForm.name.trim()) {
      showToast?.('Name cannot be empty', 'warning');
      return;
    }

    const success = saveUserProfile({
      ...editForm,
      name: editForm.name.trim()
    });

    if (success) {
      refreshProfile();
      setIsEditProfileOpen(false);
      showToast?.('Profile updated successfully! ✨', 'success');
    } else {
      showToast?.('Failed to save profile changes.', 'error');
    }
  };

  // Handle Photo File Upload with validation, canvas compression, and safe cancellation
  const handleFileUpload = async (e) => {
    setAvatarUploadError('');
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!ALLOWED_AVATAR_MIME_TYPES.has(file.type)) {
      setAvatarUploadError('Please select a valid JPEG, PNG, or WEBP image.');
      return;
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      setAvatarUploadError('Image size must be under 5 MB.');
      return;
    }

    const requestId = ++uploadRequestIdRef.current;
    setIsProcessingAvatar(true);
    try {
      const compressed = await compressAvatarImage(file, activeReaderRef);
      if (requestId !== uploadRequestIdRef.current) return;
      setSelectedAvatarUrl(compressed);
    } catch (err) {
      if (requestId !== uploadRequestIdRef.current) return;
      if (err?.message !== 'UPLOAD_CANCELLED') {
        setAvatarUploadError(err.message || 'Failed to process image file. Please try another.');
      }
    } finally {
      if (requestId === uploadRequestIdRef.current) {
        setIsProcessingAvatar(false);
      }
    }
  };

  // Apply Selected or Uploaded Avatar
  const handleApplyAvatar = () => {
    if (isProcessingAvatar) return;
    setAvatarUploadError('');
    if (selectedAvatarUrl && !isApprovedAvatarUrl(selectedAvatarUrl)) {
      setAvatarUploadError('Selected avatar is not an approved illustration or uploaded image.');
      return;
    }
    const success = saveUserProfile({ avatar: selectedAvatarUrl });
    if (success) {
      setAvatarLoadError(false);
      refreshProfile();
      setIsAvatarModalOpen(false);
      showToast?.('Avatar updated successfully!', 'success');
    } else {
      setAvatarUploadError('Could not save avatar to browser storage. Try a smaller image or select an illustration.');
      showToast?.('Failed to update avatar.', 'error');
    }
  };

  // Reset Photo to Initials
  const handleRemoveAvatar = () => {
    if (isProcessingAvatar) return;
    setSelectedAvatarUrl('');
    setAvatarUploadError('');
    const success = saveUserProfile({ avatar: '' });
    if (success) {
      setAvatarLoadError(false);
      refreshProfile();
      setIsAvatarModalOpen(false);
      showToast?.('Avatar reset to default initials.', 'info');
    } else {
      setAvatarUploadError('Could not reset avatar in browser storage.');
      showToast?.('Failed to reset avatar.', 'error');
    }
  };

  const openAvatarModal = () => {
    const current = user?.avatar || '';
    const isPreset = PRESET_AVATARS.some((item) => item.url === current);
    setSelectedAvatarUrl(current);
    setAvatarUploadError('');
    setAvatarCategoryTab(!current ? 'illustrations' : isPreset ? 'illustrations' : 'upload');
    setIsAvatarModalOpen(true);
  };

  return (
    <div className="profile-page-container">
      {/* 1. Global Header */}
      <Header />

      <main className="profile-dashboard-content" aria-label="User Profile Dashboard">
        {/* ========================================================
            2. HERO PROFILE BANNER
            ======================================================== */}
        <section className="profile-banner-card" aria-label="Profile Banner">
          <div className="profile-banner-backdrop" />
          <div className="profile-banner-tagline-quote">
            Collect moments not things ✈
          </div>

          <div className="profile-banner-left">
            {/* Circular Avatar */}
            <div className="profile-avatar-wrap">
              {user?.avatar && !avatarLoadError ? (
                <img
                  src={user.avatar}
                  alt={user.name || 'User'}
                  className="profile-avatar-img"
                  onError={() => setAvatarLoadError(true)}
                />
              ) : (
                <div className="profile-avatar-initials" aria-label={`${user?.name || 'Traveler'} initials`}>
                  {getInitials(user?.name)}
                </div>
              )}

              {/* Change Avatar / Upload Photo Button */}
              <button
                type="button"
                className="profile-avatar-camera-btn"
                onClick={openAvatarModal}
                title="Choose avatar or upload photo"
                aria-label="Choose avatar or upload photo"
              >
                <i className="fa-solid fa-camera"></i>
              </button>
            </div>

            {/* User Meta Information */}
            <div className="profile-user-info">
              <div className="profile-name-row">
                <h1 className="profile-name">{user?.name || 'Traveler'}</h1>
                <span className="profile-member-label">Travio Member</span>
              </div>
              <p className="profile-email-text">{user?.email || 'traveler@travio.io'}</p>
              
              {user?.tagline ? (
                <p className="profile-tagline">{user.tagline}</p>
              ) : (
                <button
                  type="button"
                  className="profile-tagline-add-btn"
                  onClick={() => setIsEditProfileOpen(true)}
                  title="Add your travel tagline"
                >
                  <i className="fa-solid fa-plus" style={{ fontSize: '11px' }}></i>
                  <span>Add your travel motto ✈</span>
                </button>
              )}
            </div>
          </div>

          {/* Edit Profile Action */}
          <button
            type="button"
            className="profile-btn-edit-banner"
            onClick={() => {
              setEditForm({
                name: user?.name || '',
                phone: user?.phone || '',
                location: user?.location || '',
                tagline: user?.tagline || '',
                preferredSeat: user?.preferredSeat || 'Window Seat',
                preferredClass: user?.preferredClass || 'Economy',
                currency: user?.currency || 'INR (₹)',
                language: user?.language || 'English'
              });
              setIsEditProfileOpen(true);
            }}
          >
            <i className="fa-solid fa-pen-to-square"></i>
            <span>Edit Profile</span>
          </button>
        </section>

        {/* ========================================================
            3. MAIN 2-COLUMN DASHBOARD GRID
            ======================================================== */}
        <div className="profile-main-grid">
          {/* LEFT MAIN COLUMN */}
          <div className="profile-column-left">
            {/* 3 Middle Stat Cards */}
            <div className="profile-stats-row">
              <Link to="/bookings" className="profile-stat-card" title="View your planned and upcoming trips">
                <div className="profile-stat-inner">
                  <div className="profile-stat-icon-box purple">
                    <i className="fa-solid fa-plane-departure"></i>
                  </div>
                  <div className="profile-stat-data">
                    <span className="profile-stat-val">{tripsCount}</span>
                    <span className="profile-stat-lbl">Trips Planned</span>
                  </div>
                </div>
                <span className="profile-stat-arrow">
                  <i className="fa-solid fa-chevron-right"></i>
                </span>
              </Link>

              <Link to="/explore" className="profile-stat-card" title="Explore and view visited destinations">
                <div className="profile-stat-inner">
                  <div className="profile-stat-icon-box blue">
                    <i className="fa-solid fa-location-dot"></i>
                  </div>
                  <div className="profile-stat-data">
                    <span className="profile-stat-val">{destinationsCount}</span>
                    <span className="profile-stat-lbl">Destinations Visited</span>
                  </div>
                </div>
                <span className="profile-stat-arrow">
                  <i className="fa-solid fa-chevron-right"></i>
                </span>
              </Link>

              <button
                type="button"
                className="profile-stat-card profile-stat-card--button"
                onClick={() => setIsBadgesModalOpen(true)}
                title="View your earned travel achievement badges"
              >
                <div className="profile-stat-inner">
                  <div className="profile-stat-icon-box gold">
                    <i className="fa-solid fa-star"></i>
                  </div>
                  <div className="profile-stat-data">
                    <span className="profile-stat-val">{badgesCount}</span>
                    <span className="profile-stat-lbl">Travel Badges</span>
                  </div>
                </div>
                <span className="profile-stat-arrow">
                  <i className="fa-solid fa-chevron-right"></i>
                </span>
              </button>
            </div>

            {/* Travel Badges Section (5 most relevant earned badges or empty state) */}
            <section className="profile-badges-card" aria-labelledby="travel-badges-heading">
              <div className="profile-section-header">
                <div className="profile-section-title-wrap">
                  <i className="fa-solid fa-shield-halved profile-section-title-icon"></i>
                  <h2 id="travel-badges-heading" className="profile-section-title">Travel Badges</h2>
                  <span className="profile-badge-count-pill">{earnedBadges.length} / {allBadges.length}</span>
                </div>
                <button
                  type="button"
                  className="profile-btn-link-action"
                  onClick={() => setIsBadgesModalOpen(true)}
                >
                  <span>View All</span>
                  <i className="fa-solid fa-arrow-right" style={{ fontSize: '11px' }}></i>
                </button>
              </div>

              {profileHighlightBadges.length > 0 ? (
                <div className="profile-badges-hex-grid">
                  {profileHighlightBadges.map((badge) => {
                    const unlockedDate = formatUnlockDate(badge.unlockedAt);
                    return (
                      <Link
                        key={badge.id}
                        to={`/badges/${badge.id}`}
                        className="profile-hex-badge-item"
                        title={`${badge.name}: ${badge.requirement}`}
                      >
                        <div className="profile-hex-icon-box">
                          <BadgeArtwork badgeId={badge.id} locked={false} className="profile-badge-svg" />
                        </div>
                        <h3 className="profile-badge-name">{badge.name}</h3>
                        <p className="profile-badge-desc">
                          {unlockedDate ? `Unlocked ${unlockedDate}` : badge.requirement}
                        </p>
                      </Link>
                    );
                  })}
                </div>
              ) : (
                <div className="profile-badges-empty-state">
                  <div className="profile-badges-empty-icon">
                    <i className="fa-solid fa-award"></i>
                  </div>
                  <h3>No travel badges earned yet</h3>
                  <p>Complete eligible trips, explore destinations, or save travel photos in your journal to unlock your first achievement.</p>
                  <Link to="/badges" className="profile-badges-empty-link">
                    <span>Explore All 10 Badges</span>
                    <i className="fa-solid fa-arrow-right" style={{ fontSize: '11px' }}></i>
                  </Link>
                </div>
              )}
            </section>

            {/* Personal Information Section */}
            <section className="profile-info-card" aria-labelledby="personal-info-heading">
              <div className="profile-section-header">
                <div className="profile-section-title-wrap">
                  <i className="fa-solid fa-user-circle profile-section-title-icon"></i>
                  <h2 id="personal-info-heading" className="profile-section-title">Personal Information</h2>
                </div>
                <button
                  type="button"
                  className="profile-btn-link-action"
                  onClick={() => setIsEditProfileOpen(true)}
                >
                  <i className="fa-solid fa-pen" style={{ fontSize: '11px' }}></i>
                  <span>Edit</span>
                </button>
              </div>

              <div className="profile-info-grid">
                {/* Full Name */}
                <div className="profile-info-field">
                  <div className="profile-info-icon-box">
                    <i className="fa-solid fa-user"></i>
                  </div>
                  <div className="profile-info-text-group">
                    <span className="profile-info-lbl">Full Name</span>
                    <span className="profile-info-val">{user?.name || 'Traveler'}</span>
                  </div>
                </div>

                {/* Location */}
                <div className="profile-info-field">
                  <div className="profile-info-icon-box">
                    <i className="fa-solid fa-location-dot"></i>
                  </div>
                  <div className="profile-info-text-group">
                    <span className="profile-info-lbl">Location</span>
                    <span className={user?.location ? "profile-info-val" : "profile-info-placeholder"}>
                      {user?.location || 'Not provided yet'}
                    </span>
                  </div>
                </div>

                {/* Email */}
                <div className="profile-info-field">
                  <div className="profile-info-icon-box">
                    <i className="fa-solid fa-envelope"></i>
                  </div>
                  <div className="profile-info-text-group">
                    <span className="profile-info-lbl">Email</span>
                    <span className="profile-info-val">{user?.email || 'traveler@travio.io'}</span>
                  </div>
                </div>

                {/* Member Since */}
                <div className="profile-info-field">
                  <div className="profile-info-icon-box">
                    <i className="fa-solid fa-calendar-check"></i>
                  </div>
                  <div className="profile-info-text-group">
                    <span className="profile-info-lbl">Member Since</span>
                    <span className="profile-info-val">{user?.memberSince || 'Oct 2026'}</span>
                  </div>
                </div>

                {/* Phone */}
                <div className="profile-info-field">
                  <div className="profile-info-icon-box">
                    <i className="fa-solid fa-phone"></i>
                  </div>
                  <div className="profile-info-text-group">
                    <span className="profile-info-lbl">Phone</span>
                    <span className={user?.phone ? "profile-info-val" : "profile-info-placeholder"}>
                      {user?.phone || 'Not provided yet'}
                    </span>
                  </div>
                </div>

                {/* Preferred Language */}
                <div className="profile-info-field">
                  <div className="profile-info-icon-box">
                    <i className="fa-solid fa-globe"></i>
                  </div>
                  <div className="profile-info-text-group">
                    <span className="profile-info-lbl">Preferred Language</span>
                    <span className="profile-info-val">{user?.language || 'English'}</span>
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* RIGHT SIDEBAR COLUMN */}
          <div className="profile-column-right">
            {/* Quick Links Card (Combined Wishlist & Saved Destinations + Journal) */}
            <section className="profile-quicklinks-card" aria-label="Quick Links">
              <div className="profile-section-header" style={{ marginBottom: '16px' }}>
                <div className="profile-section-title-wrap">
                  <i className="fa-solid fa-link profile-section-title-icon"></i>
                  <h2 className="profile-section-title">Quick Links</h2>
                </div>
              </div>

              <div className="profile-quicklinks-list">
                <Link to="/bookings" className="profile-quicklink-item">
                  <div className="profile-quicklink-left">
                    <div className="profile-quicklink-icon-box purple">
                      <i className="fa-solid fa-suitcase-rolling"></i>
                    </div>
                    <div className="profile-quicklink-text">
                      <span className="profile-quicklink-title">My Bookings</span>
                      <span className="profile-quicklink-subtitle">Upcoming &amp; completed trips</span>
                    </div>
                  </div>
                  <span className="profile-quicklink-arrow">
                    <i className="fa-solid fa-chevron-right"></i>
                  </span>
                </Link>

                {/* Single unified Saved Destinations & Wishlist link */}
                <Link to="/wishlist" className="profile-quicklink-item">
                  <div className="profile-quicklink-left">
                    <div className="profile-quicklink-icon-box pink">
                      <i className="fa-solid fa-heart"></i>
                    </div>
                    <div className="profile-quicklink-text">
                      <span className="profile-quicklink-title">Saved Wishlist</span>
                      <span className="profile-quicklink-subtitle">Dream places &amp; saved spots</span>
                    </div>
                  </div>
                  <span className="profile-quicklink-arrow">
                    <i className="fa-solid fa-chevron-right"></i>
                  </span>
                </Link>

                {/* Travel Journal link */}
                <Link to="/journal" className="profile-quicklink-item">
                  <div className="profile-quicklink-left">
                    <div className="profile-quicklink-icon-box violet">
                      <i className="fa-solid fa-book-open"></i>
                    </div>
                    <div className="profile-quicklink-text">
                      <span className="profile-quicklink-title">Travel Journal</span>
                      <span className="profile-quicklink-subtitle">Stories, photos &amp; memories</span>
                    </div>
                  </div>
                  <span className="profile-quicklink-arrow">
                    <i className="fa-solid fa-chevron-right"></i>
                  </span>
                </Link>
              </div>
            </section>

            {/* Travel Preferences Card */}
            <section className="profile-prefs-card" aria-label="Travel Preferences">
              <div className="profile-section-header" style={{ marginBottom: '16px' }}>
                <div className="profile-section-title-wrap">
                  <i className="fa-solid fa-sliders profile-section-title-icon"></i>
                  <h2 className="profile-section-title">Travel Preferences</h2>
                </div>
                <Link to="/settings" className="profile-btn-link-action" title="Edit in Settings">
                  <i className="fa-solid fa-gear" style={{ fontSize: '11px' }}></i>
                </Link>
              </div>

              <div className="profile-prefs-chips-grid">
                <div className="profile-pref-chip">
                  <i className="fa-solid fa-couch profile-pref-chip-icon"></i>
                  <span>{user?.preferredSeat || 'Window Seat'}</span>
                </div>
                <div className="profile-pref-chip">
                  <i className="fa-solid fa-plane profile-pref-chip-icon"></i>
                  <span>{user?.preferredClass || 'Economy'}</span>
                </div>
                <div className="profile-pref-chip">
                  <i className="fa-solid fa-indian-rupee-sign profile-pref-chip-icon"></i>
                  <span>{user?.currency || 'INR (₹)'}</span>
                </div>
                <div className="profile-pref-chip">
                  <i className="fa-solid fa-comment-dots profile-pref-chip-icon"></i>
                  <span>{user?.language || 'English'}</span>
                </div>
                <div className="profile-pref-chip">
                  <i className="fa-solid fa-moon profile-pref-chip-icon"></i>
                  <span>{user?.darkMode !== false ? 'Dark Mode' : 'Light Mode'}</span>
                </div>
              </div>
            </section>

            {/* Decorative Scenic Card */}
            <section className="profile-decorative-card" aria-label="Inspirational Travel Card">
              <div className="profile-decorative-backdrop" />
              <div className="profile-decorative-content">
                <p className="profile-decorative-script">
                  More Adventures Ahead ✈
                </p>
              </div>
            </section>
          </div>
        </div>
      </main>

      {/* ========================================================
          EDIT PROFILE MODAL
          ======================================================== */}
      {isEditProfileOpen && (
        <div className="profile-modal-overlay" onClick={handleCancelEdit}>
          <div 
            className="profile-modal-box" 
            onClick={(e) => e.stopPropagation()} 
            role="dialog" 
            aria-modal="true"
          >
            <div className="profile-modal-header">
              <h3>
                <i className="fa-solid fa-pen-to-square" style={{ color: '#a855f7' }}></i>
                <span>Edit Profile</span>
              </h3>
              <button 
                type="button" 
                className="profile-modal-close-btn"
                onClick={handleCancelEdit}
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveProfile}>
              <div className="profile-modal-body">
                <div className="profile-input-group">
                  <label htmlFor="edit-name">Full Name *</label>
                  <input
                    id="edit-name"
                    type="text"
                    className="profile-input-field"
                    value={editForm.name}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                    placeholder="Enter your name"
                    required
                  />
                </div>

                <div className="profile-input-group">
                  <label htmlFor="edit-tagline">Travel Motto / Tagline</label>
                  <input
                    id="edit-tagline"
                    type="text"
                    className="profile-input-field"
                    value={editForm.tagline}
                    onChange={(e) => setEditForm({ ...editForm, tagline: e.target.value })}
                    placeholder="e.g. New places. Same me, happier. ✈"
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                  <div className="profile-input-group">
                    <label htmlFor="edit-phone">Phone Number</label>
                    <input
                      id="edit-phone"
                      type="tel"
                      className="profile-input-field"
                      value={editForm.phone}
                      onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                      placeholder="+91 XXXXX XXXXX"
                    />
                  </div>

                  <div className="profile-input-group">
                    <label htmlFor="edit-location">Location / Home City</label>
                    <input
                      id="edit-location"
                      type="text"
                      className="profile-input-field"
                      value={editForm.location}
                      onChange={(e) => setEditForm({ ...editForm, location: e.target.value })}
                      placeholder="e.g. Mumbai, India"
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                  <div className="profile-input-group">
                    <label htmlFor="edit-seat">Preferred Seat</label>
                    <div className="profile-select-wrapper">
                      <select
                        id="edit-seat"
                        className="profile-input-field profile-select-custom"
                        value={editForm.preferredSeat}
                        onChange={(e) => setEditForm({ ...editForm, preferredSeat: e.target.value })}
                      >
                        <option value="Window Seat">🪟 Window Seat</option>
                        <option value="Aisle Seat">🚶 Aisle Seat</option>
                        <option value="Extra Legroom">✨ Extra Legroom</option>
                      </select>
                      <i className="fa-solid fa-chevron-down profile-select-chevron"></i>
                    </div>
                  </div>

                  <div className="profile-input-group">
                    <label htmlFor="edit-class">Travel Class</label>
                    <div className="profile-select-wrapper">
                      <select
                        id="edit-class"
                        className="profile-input-field profile-select-custom"
                        value={editForm.preferredClass}
                        onChange={(e) => setEditForm({ ...editForm, preferredClass: e.target.value })}
                      >
                        <option value="Economy">✈️ Economy</option>
                        <option value="Economy Prime">⭐ Economy Prime</option>
                        <option value="Business">💼 Business Class</option>
                        <option value="First Class">👑 First Class</option>
                      </select>
                      <i className="fa-solid fa-chevron-down profile-select-chevron"></i>
                    </div>
                  </div>
                </div>
              </div>

              <div className="profile-modal-footer">
                <button
                  type="button"
                  className="profile-btn-cancel"
                  onClick={handleCancelEdit}
                >
                  Cancel
                </button>
                <button type="submit" className="profile-btn-save">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================
          AVATAR MANAGEMENT MODAL (Minimal Illustrations, Initials & Upload)
          ======================================================== */}
      {isAvatarModalOpen && (
        <div className="profile-modal-overlay" onClick={closeAvatarModal}>
          <div
            className="profile-modal-box avatar-modal-box"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="avatar-modal-title"
          >
            <div className="profile-modal-header">
              <div>
                <h3 id="avatar-modal-title">Choose Your Avatar</h3>
                <p className="avatar-modal-subtitle">
                  Select a minimal illustration, use your initials, or upload a personal photo.
                </p>
              </div>
              <button
                type="button"
                className="profile-modal-close-btn"
                onClick={closeAvatarModal}
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            <div className="profile-modal-body">
              <div className="avatar-category-tabs" role="tablist" aria-label="Avatar options">
                <button
                  type="button"
                  role="tab"
                  aria-selected={avatarCategoryTab === 'illustrations'}
                  className={`avatar-category-tab ${avatarCategoryTab === 'illustrations' ? 'active' : ''}`}
                  onClick={() => setAvatarCategoryTab('illustrations')}
                >
                  Illustrations
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={avatarCategoryTab === 'initials'}
                  className={`avatar-category-tab ${avatarCategoryTab === 'initials' ? 'active' : ''}`}
                  onClick={() => setAvatarCategoryTab('initials')}
                >
                  Initials
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={avatarCategoryTab === 'upload'}
                  className={`avatar-category-tab ${avatarCategoryTab === 'upload' ? 'active' : ''}`}
                  onClick={() => setAvatarCategoryTab('upload')}
                >
                  Upload Photo
                </button>
              </div>

              {avatarCategoryTab === 'illustrations' && (
                <div className="avatar-preset-grid" role="radiogroup" aria-label="Minimal avatar illustrations">
                  {PRESET_AVATARS.map((avatar) => {
                    const isSelected = selectedAvatarUrl === avatar.url;
                    return (
                      <button
                        key={avatar.id}
                        type="button"
                        className={`avatar-preset-item ${isSelected ? 'selected' : ''}`}
                        onClick={() => {
                          setAvatarUploadError('');
                          setSelectedAvatarUrl(avatar.url);
                        }}
                        aria-pressed={isSelected}
                        title={avatar.label}
                      >
                        <img src={avatar.url} alt={`${avatar.label} minimal avatar`} />
                        {isSelected && (
                          <span className="avatar-preset-check" aria-hidden="true">
                            <i className="fa-solid fa-check"></i>
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {avatarCategoryTab === 'initials' && (
                <div className="avatar-initials-panel">
                  <button
                    type="button"
                    className={`avatar-initials-preview-card ${selectedAvatarUrl === '' ? 'selected' : ''}`}
                    onClick={() => {
                      setAvatarUploadError('');
                      setSelectedAvatarUrl('');
                    }}
                    aria-pressed={selectedAvatarUrl === ''}
                  >
                    <div className="avatar-initials-circle">
                      {getInitials(user?.name)}
                    </div>
                    <div className="avatar-initials-meta">
                      <strong>{user?.name || 'Traveler'}</strong>
                      <span>Use automatically generated initials as your profile avatar.</span>
                    </div>
                    {selectedAvatarUrl === '' && (
                      <span className="avatar-preset-check" aria-hidden="true">
                        <i className="fa-solid fa-check"></i>
                      </span>
                    )}
                  </button>
                </div>
              )}

              {avatarCategoryTab === 'upload' && (
                <div className="avatar-upload-panel">
                  <button
                    type="button"
                    className="avatar-upload-zone"
                    disabled={isProcessingAvatar}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <i className="fa-solid fa-cloud-arrow-up" style={{ fontSize: '26px', color: '#a855f7', marginBottom: '8px' }}></i>
                    <span className="avatar-upload-zone-title">
                      {isProcessingAvatar ? 'Optimizing photo…' : 'Click to upload a personal photo'}
                    </span>
                    <span className="avatar-upload-zone-hint">
                      JPEG, PNG, or WEBP · Automatically resized for reliable saving
                    </span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    style={{ display: 'none' }}
                    onChange={handleFileUpload}
                  />

                  {selectedAvatarUrl && !PRESET_AVATARS.some((p) => p.url === selectedAvatarUrl) && (
                    <div className="avatar-upload-preview-row">
                      <img src={selectedAvatarUrl} alt="Uploaded avatar preview" className="avatar-upload-preview-img" />
                      <div className="avatar-upload-preview-info">
                        <strong>Custom photo ready</strong>
                        <span>Click Save Changes to update your profile avatar.</span>
                      </div>
                      <button
                        type="button"
                        className="avatar-upload-clear-btn"
                        disabled={isProcessingAvatar}
                        onClick={() => setSelectedAvatarUrl('')}
                      >
                        Remove
                      </button>
                    </div>
                  )}

                  {avatarUploadError && (
                    <p className="avatar-upload-error" role="alert">
                      {avatarUploadError}
                    </p>
                  )}
                </div>
              )}
            </div>

            <div className="profile-modal-footer avatar-modal-footer">
              <button
                type="button"
                className="avatar-reset-link-btn"
                disabled={isProcessingAvatar}
                onClick={handleRemoveAvatar}
              >
                Reset to Initials
              </button>

              <div className="avatar-modal-actions">
                <button
                  type="button"
                  className="profile-btn-cancel"
                  onClick={closeAvatarModal}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="profile-btn-save"
                  disabled={isProcessingAvatar}
                  onClick={handleApplyAvatar}
                >
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          TRAVEL BADGES MODAL (All 10 Badges & Live Progress)
          ======================================================== */}
      {isBadgesModalOpen && (
        <div className="profile-modal-overlay" onClick={() => setIsBadgesModalOpen(false)}>
          <div
            className="profile-modal-box"
            style={{ maxWidth: '660px' }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="badges-modal-title"
          >
            <div className="profile-modal-header">
              <h3 id="badges-modal-title">
                <i className="fa-solid fa-award" style={{ color: '#fbbf24' }}></i>
                <span>All Travel Achievements ({earnedBadges.length}/{allBadges.length})</span>
              </h3>
              <button
                type="button"
                className="profile-modal-close-btn"
                onClick={() => setIsBadgesModalOpen(false)}
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            <div className="profile-modal-body" style={{ maxHeight: '62vh' }}>
              <p style={{ color: 'rgba(203, 213, 225, 0.8)', fontSize: '0.85rem', margin: '0 0 8px 0' }}>
                Earn badges by completing eligible trips, visiting destinations, logging journal photos, and saving dream spots.
              </p>

              <div className="profile-badges-modal-list">
                {allBadges.map((badge) => {
                  const unlockedDate = formatUnlockDate(badge.unlockedAt);
                  return (
                    <Link
                      key={badge.id}
                      to={`/badges/${badge.id}`}
                      className={`profile-badges-modal-item ${badge.unlocked ? 'is-unlocked' : 'is-locked'}`}
                      onClick={() => setIsBadgesModalOpen(false)}
                    >
                      <div className="profile-badges-modal-left">
                        <BadgeArtwork badgeId={badge.id} locked={!badge.unlocked} className="profile-badges-modal-art" />
                        <div className="profile-badges-modal-copy">
                          <div className="profile-badges-modal-name">{badge.name}</div>
                          <div className="profile-badges-modal-req">
                            {badge.requirement}
                            {badge.unlocked && unlockedDate ? ` · Unlocked ${unlockedDate}` : ''}
                          </div>
                          <div className="profile-badges-modal-progress">
                            <div className="profile-badges-modal-track">
                              <span style={{ width: `${badge.percentage}%`, backgroundColor: badge.unlocked ? badge.accent : '#8b5cf6' }} />
                            </div>
                            <span>{badge.progress}/{badge.target}</span>
                          </div>
                        </div>
                      </div>

                      <span className={`profile-badges-modal-status ${badge.unlocked ? 'is-unlocked' : ''}`}>
                        {badge.unlocked ? 'Unlocked' : 'Locked'}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>

            <div className="profile-modal-footer">
              <Link
                to="/badges"
                className="profile-btn-save"
                style={{ textDecoration: 'none', display: 'inline-block' }}
                onClick={() => setIsBadgesModalOpen(false)}
              >
                Go to Badges Page →
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
