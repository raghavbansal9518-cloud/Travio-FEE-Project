import { CATEGORIES, DESTINATIONS } from '../../data/destinationsData';
import { useLanguage } from '../../context/LanguageContext';
import { getOptimizedCardImage } from '../../utils/imageUtils';

export default function CategoryGrid({ selectedCategory, onSelectCategory }) {
  const { t } = useLanguage();

  return (
    <section className="category-section">
      <div className="category-header-bar">
        <div className="section-header" style={{ marginBottom: 0 }}>
          <div className="section-tag">
            <i className="fa-solid fa-layer-group"></i> {t('THEMES & VIBES')}
          </div>
          <h2 className="section-title">{t('explore.allCategories', 'EXPLORE BY CATEGORY')}</h2>
        </div>

        {selectedCategory && (
          <button 
            type="button"
            className="category-reset-btn"
            onClick={() => onSelectCategory(null)}
          >
            <i className="fa-solid fa-rotate-left"></i> {t('Show All Categories')}
          </button>
        )}
      </div>

      <div className="category-grid">
        {CATEGORIES.map((cat) => {
          const isActive = selectedCategory === cat.id;
          const categoryCount = DESTINATIONS.filter((d) => d.category === cat.id).length;

          return (
            <div
              key={cat.id}
              className={`category-card ${isActive ? 'active' : ''}`}
              onClick={() => onSelectCategory(isActive ? null : cat.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectCategory(isActive ? null : cat.id);
                }
              }}
              role="button"
              tabIndex={0}
              title={t('Filter by {name} ({count} destinations)', { name: t(cat.name, cat.name), count: categoryCount })}
            >
              <img src={getOptimizedCardImage(cat.image, 520)} alt={t(cat.name, cat.name)} className="category-card-img" decoding="async" />
              <div className="category-overlay">
                <div className="category-icon-bubble">
                  <i className={`fa-solid ${cat.icon}`}></i>
                </div>
                <h3 className="category-title">{t(cat.name, cat.name)}</h3>
                <span className="category-count">{categoryCount} {t('Destinations')}</span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
