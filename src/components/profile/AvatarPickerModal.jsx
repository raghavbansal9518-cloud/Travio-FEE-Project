import { getInitials, PRESET_AVATARS } from '../../services/userProfileService';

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
            <h3 id="avatar-modal-title">Choose Your Avatar</h3>
            <p className="avatar-modal-subtitle">
              Select a minimal illustration, use your initials, or upload a personal photo.
            </p>
          </div>
          <button
            type="button"
            className="profile-modal-close-btn"
            onClick={onClose}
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
                  {getInitials(userName)}
                </div>
                <div className="avatar-initials-meta">
                  <strong>{userName || 'Traveler'}</strong>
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
                onChange={onFileUpload}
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
            onClick={onRemoveAvatar}
          >
            Reset to Initials
          </button>

          <div className="avatar-modal-actions">
            <button
              type="button"
              className="profile-btn-cancel"
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              type="button"
              className="profile-btn-save"
              disabled={isProcessingAvatar}
              onClick={onApplyAvatar}
            >
              Save Changes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
