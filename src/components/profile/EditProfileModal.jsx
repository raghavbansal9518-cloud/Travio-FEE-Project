import { useLanguage } from '../../context/LanguageContext';

export default function EditProfileModal({
  isOpen,
  editForm,
  setEditForm,
  onCancel,
  onSubmit
}) {
  const { t } = useLanguage();
  if (!isOpen) return null;

  return (
    <div className="profile-modal-overlay" onClick={onCancel}>
      <div
        className="profile-modal-box"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={t('Edit Profile')}
      >
        <div className="profile-modal-header">
          <h3>
            <i className="fa-solid fa-pen-to-square" style={{ color: '#a855f7' }}></i>
            <span>{t('Edit Profile')}</span>
          </h3>
          <button
            type="button"
            className="profile-modal-close-btn"
            onClick={onCancel}
            aria-label={t('Close')}
          >
            ✕
          </button>
        </div>

        <form onSubmit={onSubmit}>
          <div className="profile-modal-body">
            <div className="profile-input-group">
              <label htmlFor="edit-name">{t('Full Name')} *</label>
              <input
                id="edit-name"
                type="text"
                className="profile-input-field"
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                placeholder={t('Enter your name')}
                required
              />
            </div>

            <div className="profile-input-group">
              <label htmlFor="edit-tagline">{t('Travel Motto / Tagline')}</label>
              <input
                id="edit-tagline"
                type="text"
                className="profile-input-field"
                value={editForm.tagline}
                onChange={(e) => setEditForm({ ...editForm, tagline: e.target.value })}
                placeholder={t('e.g. New places. Same me, happier. ✈')}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
              <div className="profile-input-group">
                <label htmlFor="edit-phone">{t('Phone Number')}</label>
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
                <label htmlFor="edit-location">{t('Location / Home City')}</label>
                <input
                  id="edit-location"
                  type="text"
                  className="profile-input-field"
                  value={editForm.location}
                  onChange={(e) => setEditForm({ ...editForm, location: e.target.value })}
                  placeholder={t('e.g. Mumbai, India')}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
              <div className="profile-input-group">
                <label htmlFor="edit-seat">{t('Preferred Seat')}</label>
                <div className="profile-select-wrapper">
                  <select
                    id="edit-seat"
                    className="profile-input-field profile-select-custom"
                    value={editForm.preferredSeat}
                    onChange={(e) => setEditForm({ ...editForm, preferredSeat: e.target.value })}
                  >
                    <option value="Window Seat">🪟 {t('Window Seat')}</option>
                    <option value="Aisle Seat">🚶 {t('Aisle Seat')}</option>
                    <option value="Extra Legroom">✨ {t('Extra Legroom')}</option>
                  </select>
                  <i className="fa-solid fa-chevron-down profile-select-chevron"></i>
                </div>
              </div>

              <div className="profile-input-group">
                <label htmlFor="edit-class">{t('Travel Class')}</label>
                <div className="profile-select-wrapper">
                  <select
                    id="edit-class"
                    className="profile-input-field profile-select-custom"
                    value={editForm.preferredClass}
                    onChange={(e) => setEditForm({ ...editForm, preferredClass: e.target.value })}
                  >
                    <option value="Economy">✈️ {t('Economy')}</option>
                    <option value="Economy Prime">⭐ {t('Economy Prime')}</option>
                    <option value="Business">💼 {t('Business Class')}</option>
                    <option value="First Class">👑 {t('First Class')}</option>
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
              onClick={onCancel}
            >
              {t('Cancel')}
            </button>
            <button type="submit" className="profile-btn-save">
              {t('Save Changes')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
