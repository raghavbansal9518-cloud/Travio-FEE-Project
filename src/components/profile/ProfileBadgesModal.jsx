import { Link } from 'react-router-dom';
import BadgeArtwork from '../common/BadgeArtwork';
import { useLanguage } from '../../context/LanguageContext';

export default function ProfileBadgesModal({
  isOpen,
  onClose,
  earnedCount,
  allBadges
}) {
  const { t, formatDate } = useLanguage();
  if (!isOpen) return null;

  return (
    <div className="profile-modal-overlay" onClick={onClose}>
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
            <span>{t('All Travel Achievements')} ({earnedCount}/{allBadges.length})</span>
          </h3>
          <button
            type="button"
            className="profile-modal-close-btn"
            onClick={onClose}
            aria-label={t('Close')}
          >
            ✕
          </button>
        </div>

        <div className="profile-modal-body" style={{ maxHeight: '62vh' }}>
          <p style={{ color: 'rgba(203, 213, 225, 0.8)', fontSize: '0.85rem', margin: '0 0 8px 0' }}>
            {t('Earn badges by completing eligible trips, visiting destinations, logging journal photos, and saving dream spots.')}
          </p>

          <div className="profile-badges-modal-list">
            {allBadges.map((badge) => {
              const unlockedDate = badge.unlockedAt ? formatDate(badge.unlockedAt) : '';
              return (
                <Link
                  key={badge.id}
                  to={`/badges/${badge.id}`}
                  className={`profile-badges-modal-item ${badge.unlocked ? 'is-unlocked' : 'is-locked'}`}
                  onClick={onClose}
                >
                  <div className="profile-badges-modal-left">
                    <BadgeArtwork badgeId={badge.id} locked={!badge.unlocked} className="profile-badges-modal-art" />
                    <div className="profile-badges-modal-copy">
                      <div className="profile-badges-modal-name">{t(badge.name, badge.name)}</div>
                      <div className="profile-badges-modal-req">
                        {t(badge.requirement, badge.requirement)}
                        {badge.unlocked && unlockedDate ? ` · ${t('badges.unlocked', 'Unlocked')} ${unlockedDate}` : ''}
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
                    {badge.unlocked ? t('badges.unlocked', 'Unlocked') : t('badges.locked', 'Locked')}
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
            onClick={onClose}
          >
            {t('Go to Badges Page →')}
          </Link>
        </div>
      </div>
    </div>
  );
}
