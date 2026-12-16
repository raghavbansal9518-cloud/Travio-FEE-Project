import { POPULAR_COUNTRIES } from '../../data/destinationsData';
import { useLanguage } from '../../context/LanguageContext';
import { getOptimizedCardImage } from '../../utils/imageUtils';

export default function PopularCountries({ selectedCountry, onSelectCountry }) {
  const { t } = useLanguage();

  return (
    <section className="countries-section">
      <div className="section-header">
        <div className="section-tag">
          <i className="fa-solid fa-globe"></i> {t('TOP NATIONS')}
        </div>
        <h2 className="section-title">{t('explore.popularCountries', 'POPULAR COUNTRIES')}</h2>
        <p className="section-subtitle">
          {t('Explore iconic cultures, landscapes, and experiences by country.')}
        </p>
      </div>

      <div className="countries-pills-row">
        {POPULAR_COUNTRIES.map((country) => {
          const isActive = selectedCountry && selectedCountry.toLowerCase() === country.name.toLowerCase();
          return (
            <div
              key={country.id}
              className={`country-pill-card ${isActive ? 'active' : ''}`}
              onClick={() => onSelectCountry(isActive ? null : country.name)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectCountry(isActive ? null : country.name);
                }
              }}
              role="button"
              tabIndex={0}
              title={t('Filter destinations in {country}', { country: t(country.name) })}
            >
              <img src={getOptimizedCardImage(country.image, 240)} alt={t(country.name)} className="country-thumb-circle" decoding="async" />
              <span className="country-pill-name">{t(country.name)}</span>
              <span className="country-pill-flag">{country.flag}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
