import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Header from '../components/common/Header';
import BadgeArtwork from '../components/common/BadgeArtwork';
import { useTravel } from '../context/TravelContext';
import { useLanguage } from '../context/LanguageContext';
import { DESTINATIONS } from '../data/destinationsData';
import {
  loadBadgeAchievements,
  mergeBadgesWithAchievements
} from '../services/badgeService';
import '../styles/BadgesPage.css';

const FILTERS = [
  { id: 'all', label: 'All Badges' },
  { id: 'destinations', label: 'Destinations' },
  { id: 'activities', label: 'Activities' },
  { id: 'exploration', label: 'Exploration' },
  { id: 'milestones', label: 'Milestones' }
];

const BADGE_TIPS = {
  'first-adventure': ['Confirm a trip booking or publish a trip in your journal.', 'Cancelled or sample seed bookings do not count toward this milestone.'],
  'frequent-traveller': ['Record confirmed trips across different dates and destinations.', 'Duplicate records for the same trip are counted once.'],
  'global-explorer': ['Visit destinations across 5 different countries.', 'Saved wishlist samples are excluded until you book or log a visit.'],
  'city-wanderer': ['Book trips or record visits to 5 different cities.', 'Distinct cities count once toward this badge.'],
  'mountain-explorer': ['Visit 5 unique mountain destinations in confirmed trips, journals, or marked visits.', 'Each mountain destination counts once.'],
  'beach-lover': ['Explore 5 unique coastal or beach destinations.', 'Confirmed bookings and trip journals count as visit evidence.'],
  'cultural-traveller': ['Experience 5 unique historical, heritage, or cultural destinations.', 'Book a trip or add the destination to a journal entry.'],
  'adventure-seeker': ['Book 5 qualifying adventure experiences or activities.', 'Cancelled or sample seed bookings do not count.'],
  'photo-master': ['Save 10 unique travel photographs in your published journal entries.', 'Cover and gallery photos are deduplicated automatically.'],
  'wishlist-dreamer': ['Browse Explore and save destinations you want to visit.', 'Keep at least 3 unique destinations in your wishlist to keep this badge active.']
};

// Format persisted badge timestamps consistently across detail views.
function formatUnlockDate(value, formatDateFn) {
  if (!value) return '';
  if (formatDateFn) return formatDateFn(value, { day: 'numeric', month: 'short', year: 'numeric' });
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ''
    : new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
}

// Format user-supplied and ISO visit dates without shifting date-only values.
function formatVisitDate(value, formatDateFn, fallbackLabel = 'Visit recorded') {
  if (!value) return fallbackLabel;
  if (formatDateFn) return formatDateFn(value, { day: 'numeric', month: 'short', year: 'numeric' });
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T12:00:00` : value);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
}

// Find a small set of discovery suggestions matching a badge's categories.
function getRelatedDestinations(badge) {
  const categories = badge.related || [];
  const matches = DESTINATIONS.filter((destination) => {
    const searchable = `${destination.category} ${destination.travelType} ${destination.name} ${destination.tagline}`.toLowerCase();
    return categories.some((category) => searchable.includes(category.toLowerCase()));
  });
  return matches.slice(0, 4);
}

// Render the badge's current progress and threshold in a reusable bar.
function BadgeProgressBar({ badge }) {
  const { t } = useLanguage();
  return (
    <div className="badge-progress" aria-label={`${badge.progress} ${t('phrases.of', 'of')} ${badge.target} ${t(badge.requirement, badge.requirement).toLowerCase()}`}>
      <div className="badge-progress__track">
        <span style={{ width: `${badge.percentage}%`, backgroundColor: badge.unlocked ? badge.accent : '#a855f7' }} />
      </div>
      <span className="badge-progress__count">{badge.progress}/{badge.target}</span>
    </div>
  );
}

// Render the collection card with artwork and live lock/progress state.
function BadgeCard({ badge, unlocked, onSelect }) {
  const { t } = useLanguage();
  return (
    <Link
      to={`/badges/${badge.id}`}
      className={`badge-card${unlocked ? ' is-unlocked' : ' is-locked'}`}
      onClick={onSelect}
      aria-label={`${t(badge.name, badge.name)}, ${unlocked ? t('badges.unlocked', 'unlocked') : t('badges.locked', 'locked')}, ${badge.progress} ${t('phrases.of', 'of')} ${badge.target}`}
    >
      <span className="badge-card__art-wrap">
        <BadgeArtwork badgeId={badge.id} locked={!unlocked} />
        {!unlocked && <span className="badge-card__lock material-symbols-rounded" aria-label={t('badges.locked', 'Locked')}>lock</span>}
      </span>
      <strong className="badge-card__name">{t(badge.name, badge.name)}</strong>
      <span className="badge-card__description">{t(badge.requirement, badge.requirement)}</span>
      <BadgeProgressBar badge={badge} />
      <span className={`badge-card__status${unlocked ? ' is-earned' : ''}`}>
        <span className="material-symbols-rounded" aria-hidden="true">{unlocked ? 'verified' : 'lock'}</span>
        {unlocked ? t('badges.unlocked', 'Unlocked') : t('badges.locked', 'Locked')}
      </span>
    </Link>
  );
}

// Render all detail tabs and records for one selected badge.
function BadgeDetail({ badge, achievements, onBack }) {
  const { t, formatDate } = useLanguage();
  const [activeTab, setActiveTab] = useState('overview');
  const recommendations = useMemo(() => getRelatedDestinations(badge), [badge]);
  const achievedAt = badge.unlockedAt || achievements[badge.id]?.unlockedAt;
  const tabs = [
    { id: 'overview', label: t('phrases.Overview', 'Overview'), icon: 'info' },
    { id: 'progress', label: t('badges.progress', 'My Progress'), icon: 'monitoring' },
    { id: 'destinations', label: t('phrases.Related Destinations', 'Related Destinations'), icon: 'location_on' },
    { id: 'tips', label: t('phrases.Tips', 'Tips'), icon: 'lightbulb' },
    { id: 'gallery', label: t('phrases.Gallery', 'Gallery'), icon: 'photo_library' }
  ];

  return (
    <div className="badge-detail">
      <button className="badge-back-button" type="button" onClick={onBack}>
        <span className="material-symbols-rounded" aria-hidden="true">arrow_back</span>
        {t('phrases.Back to Badges', 'Back to Badges')}
      </button>

      <section className="badge-detail__hero" style={{ '--badge-accent': badge.accent, '--badge-image': `url("${badge.image}")` }}>
        <div className="badge-detail__hero-art">
          <BadgeArtwork badgeId={badge.id} locked={!badge.unlocked} />
          {!badge.unlocked && <span className="badge-detail__lock material-symbols-rounded" aria-label={t('badges.locked', 'Locked')}>lock</span>}
        </div>
        <div className="badge-detail__hero-copy">
          <span className="badge-category-label">{t('{category} badge', { category: t(badge.category) })}</span>
          <h1>{t(badge.name, badge.name)}</h1>
          <p>{t(badge.description, badge.description)}</p>
          <div className="badge-detail__requirement">{t(badge.requirement, badge.requirement)}</div>
          <BadgeProgressBar badge={badge} />
          {achievedAt && <p className="badge-unlocked-date">{t('badges.unlocked', 'Unlocked')} {formatUnlockDate(achievedAt, formatDate)}</p>}
        </div>
      </section>

      <nav className="badge-detail__tabs" aria-label={t('Badge details')}>
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={activeTab === tab.id ? 'is-active' : ''}
            aria-pressed={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
          >
            <span className="material-symbols-rounded" aria-hidden="true">{tab.icon}</span>
            {tab.label}
          </button>
        ))}
      </nav>

      {activeTab === 'overview' && (
        <div className="badge-detail__columns">
          <section className="badge-info-panel">
            <h2><span className="material-symbols-rounded" aria-hidden="true">workspace_premium</span> {t('About This Badge')}</h2>
            <p>{t(badge.description, badge.description)} {t('Travio checks your saved trip records and your own journal entries to recognize this achievement.')}</p>
            <div className="badge-requirement-box">
              <strong>{t('How to unlock')}</strong>
              <p>{t(badge.requirement, badge.requirement)}</p>
              <BadgeProgressBar badge={badge} />
            </div>
          </section>
          <section className="badge-info-panel">
            <h2><span className="material-symbols-rounded" aria-hidden="true">conversion_path</span> {t('Your Journey')}</h2>
            {badge.records.length ? (
              <ol className="badge-journey-list">
                {badge.records.slice(0, badge.target).map((record, index) => (
                  <li key={`${badge.id}-${record.id || record.name}-${index}`}>
                    <span className="badge-journey-list__check material-symbols-rounded" aria-hidden="true">check_circle</span>
                    <span><strong>{t(record.name || record.title || 'Achievement recorded')}</strong><small>{formatVisitDate(record.date, formatDate, t('Visit recorded'))}</small></span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="badge-muted-copy">{t('No qualifying visits have been recorded yet. Your browsing and saved sample destinations do not count as visits.')}</p>
            )}
            <p className="badge-journey-remaining">
              {badge.unlocked
                ? t('Requirement complete — congratulations!')
                : t('{count} more step(s) to go.', { count: Math.max(0, badge.target - badge.progress) })}
            </p>
          </section>
        </div>
      )}

      {activeTab === 'progress' && (
        <section className="badge-info-panel">
          <h2><span className="material-symbols-rounded" aria-hidden="true">monitoring</span> {t('Your Progress')}</h2>
          <p className="badge-progress-summary">{badge.progress} {t('phrases.of', 'of')} {badge.target} — {t(badge.requirement, badge.requirement)}</p>
          <BadgeProgressBar badge={badge} />
          {achievedAt && <p className="badge-muted-copy">{t('Achievement recorded on {date}.', { date: formatUnlockDate(achievedAt, formatDate) })}</p>}
          {badge.records.length > 0 ? (
            <ol className="badge-journey-list badge-journey-list--expanded">
              {badge.records.map((record, index) => (
                <li key={`${badge.id}-progress-${record.id || record.name}-${index}`}>
                  <span className="badge-journey-list__check material-symbols-rounded" aria-hidden="true">check_circle</span>
                  <span><strong>{t(record.name || record.title || record.source)}</strong><small>{t(record.source)} · {formatVisitDate(record.date, formatDate, t('Visit recorded'))}</small></span>
                </li>
              ))}
            </ol>
          ) : <p className="badge-muted-copy">{t('No qualifying travel records yet. As you record completed trips and journal memories, your progress will update here.')}</p>}
        </section>
      )}

      {activeTab === 'destinations' && (
        <section className="badge-info-panel">
          <h2><span className="material-symbols-rounded" aria-hidden="true">explore</span> {t('Destinations to Explore')}</h2>
          <p className="badge-muted-copy">{t('These are discovery suggestions, not recorded visits. Visiting or searching them will not unlock this badge on its own.')}</p>
          <div className="badge-destination-grid">
            {recommendations.map((destination) => (
              <Link key={destination.id} to={`/destination/${destination.id}`} className="badge-destination-card">
                <img src={destination.cardImage || destination.heroImage} alt={t('{name} destination', { name: t(destination.name) })} loading="lazy" />
                <span><strong>{t(destination.name)}</strong><small>{t(destination.country)}</small></span>
                <span className="material-symbols-rounded" aria-hidden="true">arrow_outward</span>
              </Link>
            ))}
            {!recommendations.length && <p className="badge-muted-copy">{t('There are no matching destination suggestions available yet.')}</p>}
          </div>
        </section>
      )}

      {activeTab === 'tips' && (
        <section className="badge-info-panel">
          <h2><span className="material-symbols-rounded" aria-hidden="true">tips_and_updates</span> {t('Tips for This Achievement')}</h2>
          <ul className="badge-tips-list">
            {(BADGE_TIPS[badge.id] || []).map((tip) => <li key={tip}>{t(tip)}</li>)}
          </ul>
          <p className="badge-muted-copy">{t('Progress is calculated from completed or user-recorded travel only. Sample content, searches, and page views are excluded.')}</p>
        </section>
      )}

      {activeTab === 'gallery' && (
        <section className="badge-info-panel">
          <h2><span className="material-symbols-rounded" aria-hidden="true">photo_library</span> {t('Destination Gallery')}</h2>
          <p className="badge-muted-copy">{t('Destination inspiration from Travio. These photographs are suggestions and do not represent your personal visit history.')}</p>
          <div className="badge-gallery">
            {recommendations.map((destination) => (
              <figure key={destination.id}>
                <img src={destination.heroImage || destination.cardImage} alt={t('{name} scenery', { name: t(destination.name) })} loading="lazy" />
                <figcaption>{t(destination.name)}, {t(destination.country)}</figcaption>
              </figure>
            ))}
            {!recommendations.length && <p className="badge-muted-copy">{t('No destination images are available for this badge yet.')}</p>}
          </div>
        </section>
      )}
    </div>
  );
}

// Present a transition-only celebration for the specific newly unlocked badge.
function UnlockCelebration({ badge, onView, onKeep, onClose }) {
  const { t } = useLanguage();
  return (
    <div className="badge-celebration-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section className="badge-celebration" role="dialog" aria-modal="true" aria-labelledby="badge-celebration-title">
        <button type="button" className="badge-celebration__close" aria-label={t('Close celebration')} onClick={onClose}>
          <span className="material-symbols-rounded" aria-hidden="true">close</span>
        </button>
        <div className="badge-confetti" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /></div>
        <BadgeArtwork badgeId={badge.id} />
        <span className="badge-category-label">{t('Achievement earned')}</span>
        <h2 id="badge-celebration-title">{t('Badge Unlocked!')}</h2>
        <strong>{t(badge.name, badge.name)}</strong>
        <p>{t(badge.description, badge.description)}</p>
        <div className="badge-celebration__actions">
          <button type="button" className="badge-button badge-button--secondary" onClick={onView}>{t('View Badge')}</button>
          <button type="button" className="badge-button badge-button--primary" onClick={onKeep}>{t('Keep Exploring')}</button>
        </div>
      </section>
    </div>
  );
}

// Coordinate live progress, filtering, details, and queued unlock celebrations.
export default function BadgesPage() {
  const { t, formatDate } = useLanguage();
  const { badgeId } = useParams();
  const navigate = useNavigate();
  const {
    badges: liveBadges,
    badgeUnlockQueue,
    dismissBadgeUnlock,
    showToast
  } = useTravel();
  const [activeFilter, setActiveFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [achievements, setAchievements] = useState({});
  const [error, setError] = useState('');

  useEffect(() => {
    const sync = () => {
      try {
        setAchievements(loadBadgeAchievements());
        setError('');
      } catch (loadError) {
        setError(loadError.message || 'Badge progress could not be loaded.');
        showToast?.('Badge progress could not be loaded. Please check your saved travel data.', 'error');
      }
    };
    sync();
    window.addEventListener('travio_profile_updated', sync);
    window.addEventListener('travio_data_changed', sync);
    return () => {
      window.removeEventListener('travio_profile_updated', sync);
      window.removeEventListener('travio_data_changed', sync);
    };
  }, [liveBadges, showToast]);

  const badges = useMemo(
    () => mergeBadgesWithAchievements(liveBadges, achievements),
    [liveBadges, achievements]
  );

  const filteredBadges = useMemo(() => {
    const search = query.trim().toLowerCase();
    return badges.filter((badge) => {
      const matchesFilter = activeFilter === 'all' || badge.filter === activeFilter;
      const matchesSearch = !search || `${badge.name} ${badge.category} ${badge.description} ${badge.requirement}`.toLowerCase().includes(search);
      return matchesFilter && matchesSearch;
    });
  }, [badges, activeFilter, query]);

  const earnedBadges = useMemo(() => badges
    .filter((badge) => badge.unlocked)
    .sort((first, second) =>
      new Date(second.unlockedAt || achievements[second.id]?.unlockedAt || 0)
      - new Date(first.unlockedAt || achievements[first.id]?.unlockedAt || 0)
    ), [badges, achievements]);
  const { totalBadges, unlockedCount } = useMemo(() => badges.reduce((summary, badge) => {
    summary.totalBadges += 1;
    if (badge.unlocked) summary.unlockedCount += 1;
    return summary;
  }, { totalBadges: 0, unlockedCount: 0 }), [badges]);
  const lockedCount = Math.max(0, totalBadges - unlockedCount);
  const progressPercent = totalBadges
    ? Math.min(100, Math.max(0, Math.round((unlockedCount / totalBadges) * 100)))
    : 0;
  const selectedBadge = badges.find((badge) => badge.id === badgeId);
  const currentCelebrationId = badgeUnlockQueue[0];
  const currentCelebration = badges.find((badge) => badge.id === currentCelebrationId);

  // Allow Escape to dismiss the active celebration and clean up its listener.
  useEffect(() => {
    if (!currentCelebration) return undefined;
    // Dismiss the active queue item when Escape is pressed.
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') dismissBadgeUnlock(currentCelebrationId);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentCelebration, currentCelebrationId, dismissBadgeUnlock]);

  // Dismiss only the first queued celebration; later unlocks remain queued.
  const dismissCelebration = () => {
    if (currentCelebrationId) dismissBadgeUnlock(currentCelebrationId);
  };
  // Close the celebration and navigate to the badge that triggered it.
  const openBadgeFromCelebration = () => {
    const id = currentCelebrationId;
    dismissCelebration();
    if (id) navigate(`/badges/${id}`);
  };
  // Close the celebration and return to the badge collection.
  const keepExploring = () => {
    dismissCelebration();
    navigate('/badges');
  };

  return (
    <>
      <Header />
      <div className="badges-page">
        {badgeId ? (
          selectedBadge ? (
            <BadgeDetail
              badge={selectedBadge}
              achievements={achievements}
              onBack={() => navigate('/badges')}
            />
          ) : (
            <div className="badge-detail badge-detail--loading" aria-live="polite">
              {error ? <p role="alert">{t(error)}</p> : badges.length ? <p>{t('Badge not found.')}</p> : <p>{t('Loading badge details…')}</p>}
              <button className="badge-back-button" type="button" onClick={() => navigate('/badges')}>{t('phrases.Back to Badges', 'Back to Badges')}</button>
            </div>
          )
        ) : (
          <>
            <section className="badges-hero">
              <div className="badges-hero__image" aria-hidden="true" />
              <svg className="badges-hero__flight" viewBox="0 0 420 120" aria-hidden="true">
                <path d="M10 87 C92 14 171 107 251 48 S359 24 405 38" fill="none" stroke="rgba(218,188,255,.75)" strokeWidth="1.5" strokeDasharray="5 7" />
                <circle cx="10" cy="87" r="3" fill="#dfaeff" /><circle cx="405" cy="38" r="3" fill="#dfaeff" />
              </svg>
              <span className="material-symbols-rounded badges-hero__plane" aria-hidden="true">flight</span>
              <div className="badges-hero__copy">
                <span className="material-symbols-rounded badges-hero__trophy" aria-hidden="true">emoji_events</span>
                <div>
                  <span className="badges-eyebrow">{t('YOUR JOURNEY, CELEBRATED')}</span>
                  <h1>{t('badges.title')}</h1>
                  <p>{t('badges.subtitle')}</p>
                </div>
              </div>
              <p className="badges-hero__script">{t('Collect Memories')}<br />{t('Earn Badges')}<br />{t('Explore More')} <span aria-hidden="true">♥</span></p>
            </section>

            <div className="badges-main">
              <div className="badges-toolbar">
                <div className="badges-filters" role="group" aria-label={t('Filter badges by category')}>
                  {FILTERS.map((filter) => (
                    <button key={filter.id} type="button" className={activeFilter === filter.id ? 'is-active' : ''} onClick={() => setActiveFilter(filter.id)}>
                      {filter.id === 'all' ? t('badges.allBadges', 'All Badges') : filter.id === 'destinations' ? t('nav.destinations', 'Destinations') : filter.id === 'activities' ? t('nav.activities', 'Activities') : t(`phrases.${filter.label}`, filter.label)}
                    </button>
                  ))}
                </div>
                <label className="badges-search">
                  <span className="material-symbols-rounded" aria-hidden="true">search</span>
                  <span className="badges-sr-only">{t('Search badges')}</span>
                  <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t('phrases.Search badges...', 'Search badges…')} />
                  {query && <button type="button" aria-label={t('Clear badge search')} onClick={() => setQuery('')}><span className="material-symbols-rounded" aria-hidden="true">close</span></button>}
                </label>
              </div>

              {error && <p className="badges-error" role="alert">{t(error)}</p>}

              <div className="badges-layout">
                <section className="badges-collection" aria-labelledby="badges-collection-title">
                  <div className="badges-section-heading">
                    <div><span className="badges-eyebrow">{t('KEEP EXPLORING')}</span><h2 id="badges-collection-title">{t('badges.allBadges')}</h2></div>
                    <span>{filteredBadges.length} {t('phrases.of', 'of')} {totalBadges} {t('nav.badges', 'badges').toLowerCase()}</span>
                  </div>
                  {filteredBadges.length ? (
                    <div className="badges-grid">
                      {filteredBadges.map((badge) => (
                        <BadgeCard key={badge.id} badge={badge} unlocked={badge.unlocked} />
                      ))}
                    </div>
                  ) : (
                    <div className="badges-empty">
                      <span className="material-symbols-rounded" aria-hidden="true">search_off</span>
                      <h3>{t('No badges found')}</h3>
                      <p>{t('Try another category or search term.')}</p>
                      <button className="badge-button badge-button--secondary" type="button" onClick={() => { setActiveFilter('all'); setQuery(''); }}>{t('Clear filters')}</button>
                    </div>
                  )}
                </section>

                <aside className="badges-sidebar" aria-label={t('Badge progress and recent achievements')}>
                  <section className="badge-side-panel">
                    <div className="badge-side-panel__heading"><span className="material-symbols-rounded" aria-hidden="true">insights</span><h2>{t('badges.progress', 'Your Badge Progress')}</h2></div>
                    <div className="badge-total-progress">
                      <div className="badge-total-progress__ring" style={{ '--badge-progress': `${progressPercent}%` }}>
                        <strong>{unlockedCount}</strong><span>/ {totalBadges}</span>
                      </div>
                      <div><strong>{unlockedCount} {t('phrases.Badges Unlocked', 'Badges Unlocked')}</strong><p>{lockedCount} {t('badges.locked', 'Locked')} · {t('phrases.Keep exploring to earn more achievements.', 'Keep exploring to earn more achievements.')}</p></div>
                    </div>
                    <div className="badge-side-progress" role="progressbar" aria-label={t('Badge collection progress')} aria-valuemin="0" aria-valuemax={totalBadges} aria-valuenow={unlockedCount}>
                      <span style={{ width: `${progressPercent}%` }} />
                    </div>
                    <p className="badge-side-caption">{unlockedCount} {t('phrases.of', 'of')} {totalBadges} {t('phrases.badges earned', 'badges earned')} · {progressPercent}%</p>
                  </section>

                  <section className="badge-side-panel">
                    <div className="badge-side-panel__heading"><span className="material-symbols-rounded" aria-hidden="true">workspace_premium</span><h2>{t('phrases.Recent Badges', 'Recent Badges')}</h2><button type="button" aria-label={t('phrases.View All', 'View All')} onClick={() => { setActiveFilter('all'); setQuery(''); document.getElementById('badges-collection-title')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}>{t('phrases.View All', 'View All')} <span className="material-symbols-rounded" aria-hidden="true">arrow_forward</span></button></div>
                    {earnedBadges.length ? (
                      <ul className="badge-recent-list">
                        {earnedBadges.slice(0, 4).map((badge) => (
                          <li key={badge.id}>
                            <Link to={`/badges/${badge.id}`}>
                              <BadgeArtwork badgeId={badge.id} />
                              <span><strong>{t(badge.name, badge.name)}</strong><small>{formatUnlockDate(achievements[badge.id]?.unlockedAt, formatDate)}</small></span>
                              <span className="badge-recent-status">{t('badges.unlocked', 'Unlocked')}</span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    ) : <p className="badge-side-empty">{t('Your earned badges will appear here when you complete a real travel achievement.')}</p>}
                  </section>

                  <blockquote className="badges-quote">“{t('phrases.The world is full of places waiting for your stories.', 'The world is full of places waiting for your stories.')}”<span /></blockquote>
                  <p className="badges-data-note">{t('phrases.Progress is based on this browser profile\'s recorded travel data.', 'Progress is based on this browser profile\'s recorded travel data.')}</p>
                </aside>
              </div>
            </div>
          </>
        )}
      </div>
      {currentCelebration && (
        <UnlockCelebration
          badge={currentCelebration}
          onView={openBadgeFromCelebration}
          onKeep={keepExploring}
          onClose={dismissCelebration}
        />
      )}
    </>
  );
}
