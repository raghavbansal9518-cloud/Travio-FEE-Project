import { getInitials, PRESET_AVATARS } from '../../services/userProfileService';
import { useLanguage } from '../../context/LanguageContext';

export default function AvatarPickerModal({
  isOpen,
  onClose,
  avatarCategoryTab,
  setAvatarCategoryTab,
  selectedAvatarUrl,
  setSelectedAvatarUrl,
  avatarUploadError,
  setAvatarUploadError,
  isProcessingAvatar,
  fileInputRef,
  onFileUpload,
  onApplyAvatar,
  onRemoveAvatar,
  userName
}) {
  const { t } = useLanguage();
  if (!isOpen) return null;

  return (
    <div className="profile-modal-overlay" onClick={onClose}>
      <div
        className="profile-modal-box avatar-modal-box"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="avatar-modal-title"
      >
        <div className="profile-modal-header">
          <div>
            <h3 id="avatar-modal-title">{t('Choose Your Avatar')}</h3>
            <p className="avatar-modal-subtitle">
              {t('Select a minimal illustration, use your initials, or upload a personal photo.')}
            </p>
          </div>
          <button
            type="button"
            className="profile-modal-close-btn"
            onClick={onClose}
            aria-label={t('Close')}
          >
            ✕
          </button>
        </div>

        <div className="profile-modal-body">
          <div className="avatar-category-tabs" role="tablist" aria-label={t('Avatar options')}>
            <button
              type="button"
              role="tab"
              aria-selected={avatarCategoryTab === 'illustrations'}
              className={`avatar-category-tab ${avatarCategoryTab === 'illustrations' ? 'active' : ''}`}
              onClick={() => setAvatarCategoryTab('illustrations')}
            >
              {t('Illustrations')}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={avatarCategoryTab === 'initials'}
              className={`avatar-category-tab ${avatarCategoryTab === 'initials' ? 'active' : ''}`}
              onClick={() => setAvatarCategoryTab('initials')}
            >
              {t('Initials')}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={avatarCategoryTab === 'upload'}
              className={`avatar-category-tab ${avatarCategoryTab === 'upload' ? 'active' : ''}`}
              onClick={() => setAvatarCategoryTab('upload')}
            >
              {t('Upload Photo')}
            </button>
          </div>

          {avatarCategoryTab === 'illustrations' && (
            <div className="avatar-preset-grid" role="radiogroup" aria-label={t('Minimal avatar illustrations')}>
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
                  {getInitials(userName)}
                </div>
                <div className="avatar-initials-meta">
                  <strong>{userName || t('Traveler')}</strong>
                  <span>{t('Use automatically generated initials as your profile avatar.')}</span>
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
                  {isProcessingAvatar ? t('Optimizing photo…') : t('Click to upload a personal photo')}
                </span>
                <span className="avatar-upload-zone-hint">
                  {t('JPEG, PNG, or WEBP · Automatically resized for reliable saving')}
                </span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                style={{ display: 'none' }}
                onChange={onFileUpload}
              />

              {selectedAvatarUrl && !PRESET_AVATARS.some((p) => p.url === selectedAvatarUrl) && (
                <div className="avatar-upload-preview-row">
                  <img src={selectedAvatarUrl} alt={t('Uploaded avatar preview')} className="avatar-upload-preview-img" />
                  <div className="avatar-upload-preview-info">
                    <strong>{t('Custom photo ready')}</strong>
                    <span>{t('Click Save Changes to update your profile avatar.')}</span>
                  </div>
                  <button
                    type="button"
                    className="avatar-upload-clear-btn"
                    disabled={isProcessingAvatar}
                    onClick={() => setSelectedAvatarUrl('')}
                  >
                    {t('Remove')}
                  </button>
                </div>
              )}

              {avatarUploadError && (
                <p className="avatar-upload-error" role="alert">
                  {t(avatarUploadError)}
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
            onClick={onRemoveAvatar}
          >
            {t('Reset to Initials')}
          </button>

          <div className="avatar-modal-actions">
            <button
              type="button"
              className="profile-btn-cancel"
              onClick={onClose}
            >
              {t('Cancel')}
            </button>
            <button
              type="button"
              className="profile-btn-save"
              disabled={isProcessingAvatar}
              onClick={onApplyAvatar}
            >
              {t('Save Changes')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
