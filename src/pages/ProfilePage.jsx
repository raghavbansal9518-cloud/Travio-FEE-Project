import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import Header from '../components/common/Header';
import BadgeArtwork from '../components/common/BadgeArtwork';
import EditProfileModal from '../components/profile/EditProfileModal';
import AvatarPickerModal from '../components/profile/AvatarPickerModal';
import ProfileBadgesModal from '../components/profile/ProfileBadgesModal';
import {
  getCurrentUser,
  saveUserProfile,
  getInitials,
  isApprovedAvatarUrl,
  PRESET_AVATARS
} from '../services/userProfileService';
import {
  calculateBadgeProgress,
  calculateTravelStats,
  loadBadgeAchievements,
  mergeBadgesWithAchievements
} from '../services/badgeService';
import { useTravel } from '../context/TravelContext';
import { useLanguage } from '../context/LanguageContext';
import '../styles/ProfilePage.css';

const ALLOWED_AVATAR_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const MAX_COMPRESSED_DATA_URL_LENGTH = 220000;
const AVATAR_MAX_DIMENSION = 256;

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
  const { t, formatDate } = useLanguage();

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

  // Compute account-scoped active stats matching Dashboard & Badges (excluding cancelled/demo records)
  const profileStats = calculateTravelStats(wishlist, bookings, 'all');

  const tripsCount = profileStats.trips;
  const destinationsCount = profileStats.destinations;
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
      showToast?.(t('Name cannot be empty'), 'warning');
      return;
    }

    const success = saveUserProfile({
      ...editForm,
      name: editForm.name.trim()
    });

    if (success) {
      refreshProfile();
      setIsEditProfileOpen(false);
      showToast?.(t('Profile updated successfully! ✨'), 'success');
    } else {
      showToast?.(t('Failed to save profile changes.'), 'error');
    }
  };

  // Handle Photo File Upload with validation, canvas compression, and safe cancellation
  const handleFileUpload = async (e) => {
    setAvatarUploadError('');
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!ALLOWED_AVATAR_MIME_TYPES.has(file.type)) {
      setAvatarUploadError(t('Please select a valid JPEG, PNG, or WEBP image.'));
      return;
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      setAvatarUploadError(t('Image size must be under 5 MB.'));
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
        setAvatarUploadError(err.message || t('Failed to process image file. Please try another.'));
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
      setAvatarUploadError(t('Selected avatar is not an approved illustration or uploaded image.'));
      return;
    }
    const success = saveUserProfile({ avatar: selectedAvatarUrl });
    if (success) {
      setAvatarLoadError(false);
      refreshProfile();
      setIsAvatarModalOpen(false);
      showToast?.(t('Avatar updated successfully!'), 'success');
    } else {
      setAvatarUploadError(t('Could not save avatar to browser storage. Try a smaller image or select an illustration.'));
      showToast?.(t('Failed to update avatar.'), 'error');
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
      showToast?.(t('Avatar reset to default initials.'), 'info');
    } else {
      setAvatarUploadError(t('Could not reset avatar in browser storage.'));
      showToast?.(t('Failed to reset avatar.'), 'error');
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

      <div className="profile-dashboard-content" aria-label={t('User Profile Dashboard')}>
        {/* ========================================================
            2. HERO PROFILE BANNER
            ======================================================== */}
        <section className="profile-banner-card" aria-label={t('Profile Banner')}>
          <div className="profile-banner-backdrop" />
          <div className="profile-banner-tagline-quote">
            {t('Collect moments not things')} ✈
          </div>

          <div className="profile-banner-left">
            {/* Circular Avatar */}
            <div className="profile-avatar-wrap">
              {user?.avatar && !avatarLoadError ? (
                <img
                  src={user.avatar}
                  alt={user.name || t('User')}
                  className="profile-avatar-img"
                  onError={() => setAvatarLoadError(true)}
                />
              ) : (
                <div className="profile-avatar-initials" aria-label={`${user?.name || t('Traveler')} ${t('initials')}`}>
                  {getInitials(user?.name)}
                </div>
              )}

              {/* Change Avatar / Upload Photo Button */}
              <button
                type="button"
                className="profile-avatar-camera-btn"
                onClick={openAvatarModal}
                title={t('Choose avatar or upload photo')}
                aria-label={t('Choose avatar or upload photo')}
              >
                <i className="fa-solid fa-camera"></i>
              </button>
            </div>

            {/* User Meta Information */}
            <div className="profile-user-info">
              <div className="profile-name-row">
                <h1 className="profile-name">{user?.name || t('Traveler')}</h1>
                <span className="profile-member-label">{t('Travio Member')}</span>
              </div>
              <p className="profile-email-text">{user?.email || 'traveler@travio.io'}</p>
              
              {user?.tagline ? (
                <p className="profile-tagline">{t(user.tagline)}</p>
              ) : (
                <button
                  type="button"
                  className="profile-tagline-add-btn"
                  onClick={() => setIsEditProfileOpen(true)}
                  title={t('Add your travel tagline')}
                >
                  <i className="fa-solid fa-plus" style={{ fontSize: '11px' }}></i>
                  <span>{t('Add your travel motto ✈')}</span>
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
            <span>{t('Edit Profile')}</span>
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
              <Link to="/bookings" className="profile-stat-card" title={t('View your planned and upcoming trips')}>
                <div className="profile-stat-inner">
                  <div className="profile-stat-icon-box purple">
                    <i className="fa-solid fa-plane-departure"></i>
                  </div>
                  <div className="profile-stat-data">
                    <span className="profile-stat-val">{tripsCount}</span>
                    <span className="profile-stat-lbl">{t('Trips Planned')}</span>
                  </div>
                </div>
                <span className="profile-stat-arrow">
                  <i className="fa-solid fa-chevron-right"></i>
                </span>
              </Link>

              <Link to="/explore" className="profile-stat-card" title={t('Explore and view visited destinations')}>
                <div className="profile-stat-inner">
                  <div className="profile-stat-icon-box blue">
                    <i className="fa-solid fa-location-dot"></i>
                  </div>
                  <div className="profile-stat-data">
                    <span className="profile-stat-val">{destinationsCount}</span>
                    <span className="profile-stat-lbl">{t('Destinations Visited')}</span>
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
                title={t('View your earned travel achievement badges')}
              >
                <div className="profile-stat-inner">
                  <div className="profile-stat-icon-box gold">
                    <i className="fa-solid fa-star"></i>
                  </div>
                  <div className="profile-stat-data">
                    <span className="profile-stat-val">{badgesCount}</span>
                    <span className="profile-stat-lbl">{t('Travel Badges')}</span>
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
                  <h2 id="travel-badges-heading" className="profile-section-title">{t('Travel Badges')}</h2>
                  <span className="profile-badge-count-pill">{earnedBadges.length} / {allBadges.length}</span>
                </div>
                <button
                  type="button"
                  className="profile-btn-link-action"
                  onClick={() => setIsBadgesModalOpen(true)}
                >
                  <span>{t('phrases.View All', 'View All')}</span>
                  <i className="fa-solid fa-arrow-right" style={{ fontSize: '11px' }}></i>
                </button>
              </div>

              {profileHighlightBadges.length > 0 ? (
                <div className="profile-badges-hex-grid">
                  {profileHighlightBadges.map((badge) => {
                    const unlockedDate = badge.unlockedAt ? formatDate(badge.unlockedAt) : '';
                    return (
                      <Link
                        key={badge.id}
                        to={`/badges/${badge.id}`}
                        className="profile-hex-badge-item"
                        title={`${t(badge.name, badge.name)}: ${t(badge.requirement, badge.requirement)}`}
                      >
                        <div className="profile-hex-icon-box">
                          <BadgeArtwork badgeId={badge.id} locked={false} className="profile-badge-svg" />
                        </div>
                        <h3 className="profile-badge-name">{t(badge.name, badge.name)}</h3>
                        <p className="profile-badge-desc">
                          {unlockedDate ? `${t('badges.unlocked', 'Unlocked')} ${unlockedDate}` : t(badge.requirement, badge.requirement)}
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
                  <h3>{t('No travel badges earned yet')}</h3>
                  <p>{t('Complete eligible trips, explore destinations, or save travel photos in your journal to unlock your first achievement.')}</p>
                  <Link to="/badges" className="profile-badges-empty-link">
                    <span>{t('Explore All 10 Badges')}</span>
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
                  <h2 id="personal-info-heading" className="profile-section-title">{t('Personal Information')}</h2>
                </div>
                <button
                  type="button"
                  className="profile-btn-link-action"
                  onClick={() => setIsEditProfileOpen(true)}
                >
                  <i className="fa-solid fa-pen" style={{ fontSize: '11px' }}></i>
                  <span>{t('Edit')}</span>
                </button>
              </div>

              <div className="profile-info-grid">
                {/* Full Name */}
                <div className="profile-info-field">
                  <div className="profile-info-icon-box">
                    <i className="fa-solid fa-user"></i>
                  </div>
                  <div className="profile-info-text-group">
                    <span className="profile-info-lbl">{t('Full Name')}</span>
                    <span className="profile-info-val">{user?.name || t('Traveler')}</span>
                  </div>
                </div>

                {/* Location */}
                <div className="profile-info-field">
                  <div className="profile-info-icon-box">
                    <i className="fa-solid fa-location-dot"></i>
                  </div>
                  <div className="profile-info-text-group">
                    <span className="profile-info-lbl">{t('Location')}</span>
                    <span className={user?.location ? "profile-info-val" : "profile-info-placeholder"}>
                      {t(user?.location || 'Not provided yet')}
                    </span>
                  </div>
                </div>

                {/* Email */}
                <div className="profile-info-field">
                  <div className="profile-info-icon-box">
                    <i className="fa-solid fa-envelope"></i>
                  </div>
                  <div className="profile-info-text-group">
                    <span className="profile-info-lbl">{t('Email')}</span>
                    <span className="profile-info-val">{user?.email || 'traveler@travio.io'}</span>
                  </div>
                </div>

                {/* Member Since */}
                <div className="profile-info-field">
                  <div className="profile-info-icon-box">
                    <i className="fa-solid fa-calendar-check"></i>
                  </div>
                  <div className="profile-info-text-group">
                    <span className="profile-info-lbl">{t('Member Since')}</span>
                    <span className="profile-info-val">{t(user?.memberSince || 'Oct 2026')}</span>
                  </div>
                </div>

                {/* Phone */}
                <div className="profile-info-field">
                  <div className="profile-info-icon-box">
                    <i className="fa-solid fa-phone"></i>
                  </div>
                  <div className="profile-info-text-group">
                    <span className="profile-info-lbl">{t('Phone')}</span>
                    <span className={user?.phone ? "profile-info-val" : "profile-info-placeholder"}>
                      {user?.phone || t('Not provided yet')}
                    </span>
                  </div>
                </div>

                {/* Preferred Language */}
                <div className="profile-info-field">
                  <div className="profile-info-icon-box">
                    <i className="fa-solid fa-globe"></i>
                  </div>
                  <div className="profile-info-text-group">
                    <span className="profile-info-lbl">{t('Preferred Language')}</span>
                    <span className="profile-info-val">{t(user?.language || 'English')}</span>
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* RIGHT SIDEBAR COLUMN */}
          <div className="profile-column-right">
            {/* Quick Links Card (Combined Wishlist & Saved Destinations + Journal) */}
            <section className="profile-quicklinks-card" aria-label={t('Quick Links')}>
              <div className="profile-section-header" style={{ marginBottom: '16px' }}>
                <div className="profile-section-title-wrap">
                  <i className="fa-solid fa-link profile-section-title-icon"></i>
                  <h2 className="profile-section-title">{t('Quick Links')}</h2>
                </div>
              </div>

              <div className="profile-quicklinks-list">
                <Link to="/bookings" className="profile-quicklink-item">
                  <div className="profile-quicklink-left">
                    <div className="profile-quicklink-icon-box purple">
                      <i className="fa-solid fa-suitcase-rolling"></i>
                    </div>
                    <div className="profile-quicklink-text">
                      <span className="profile-quicklink-title">{t('My Bookings')}</span>
                      <span className="profile-quicklink-subtitle">{t('Upcoming & completed trips')}</span>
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
                      <span className="profile-quicklink-title">{t('Saved Wishlist')}</span>
                      <span className="profile-quicklink-subtitle">{t('Dream places & saved spots')}</span>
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
                      <span className="profile-quicklink-title">{t('Travel Journal')}</span>
                      <span className="profile-quicklink-subtitle">{t('Stories, photos & memories')}</span>
                    </div>
                  </div>
                  <span className="profile-quicklink-arrow">
                    <i className="fa-solid fa-chevron-right"></i>
                  </span>
                </Link>
              </div>
            </section>

            {/* Travel Preferences Card */}
            <section className="profile-prefs-card" aria-label={t('Travel Preferences')}>
              <div className="profile-section-header" style={{ marginBottom: '16px' }}>
                <div className="profile-section-title-wrap">
                  <i className="fa-solid fa-sliders profile-section-title-icon"></i>
                  <h2 className="profile-section-title">{t('Travel Preferences')}</h2>
                </div>
                <Link to="/settings" className="profile-btn-link-action" title={t('Edit in Settings')}>
                  <i className="fa-solid fa-gear" style={{ fontSize: '11px' }}></i>
                </Link>
              </div>

              <div className="profile-prefs-chips-grid">
                <div className="profile-pref-chip">
                  <i className="fa-solid fa-couch profile-pref-chip-icon"></i>
                  <span>{t(user?.preferredSeat || 'Window Seat')}</span>
                </div>
                <div className="profile-pref-chip">
                  <i className="fa-solid fa-plane profile-pref-chip-icon"></i>
                  <span>{t(user?.preferredClass || 'Economy')}</span>
                </div>
                <div className="profile-pref-chip">
                  <i className="fa-solid fa-indian-rupee-sign profile-pref-chip-icon"></i>
                  <span>{t(user?.currency || 'INR (₹)')}</span>
                </div>
                <div className="profile-pref-chip">
                  <i className="fa-solid fa-comment-dots profile-pref-chip-icon"></i>
                  <span>{t(user?.language || 'English')}</span>
                </div>
                <div className="profile-pref-chip">
                  <i className="fa-solid fa-moon profile-pref-chip-icon"></i>
                  <span>{user?.darkMode !== false ? t('Dark Mode') : t('Light Mode')}</span>
                </div>
              </div>
            </section>

            {/* Decorative Scenic Card */}
            <section className="profile-decorative-card" aria-label={t('Inspirational Travel Card')}>
              <div className="profile-decorative-backdrop" />
              <div className="profile-decorative-content">
                <p className="profile-decorative-script">
                  {t('More Adventures Ahead')} ✈
                </p>
              </div>
            </section>
          </div>
        </div>
      </div>

      <EditProfileModal
        isOpen={isEditProfileOpen}
        editForm={editForm}
        setEditForm={setEditForm}
        onCancel={handleCancelEdit}
        onSubmit={handleSaveProfile}
      />

      <AvatarPickerModal
        isOpen={isAvatarModalOpen}
        onClose={closeAvatarModal}
        avatarCategoryTab={avatarCategoryTab}
        setAvatarCategoryTab={setAvatarCategoryTab}
        selectedAvatarUrl={selectedAvatarUrl}
        setSelectedAvatarUrl={setSelectedAvatarUrl}
        avatarUploadError={avatarUploadError}
        setAvatarUploadError={setAvatarUploadError}
        isProcessingAvatar={isProcessingAvatar}
        fileInputRef={fileInputRef}
        onFileUpload={handleFileUpload}
        onApplyAvatar={handleApplyAvatar}
        onRemoveAvatar={handleRemoveAvatar}
        userName={user?.name}
      />

      <ProfileBadgesModal
        isOpen={isBadgesModalOpen}
        onClose={() => setIsBadgesModalOpen(false)}
        earnedCount={earnedBadges.length}
        allBadges={allBadges}
      />
    </div>
  );
}
