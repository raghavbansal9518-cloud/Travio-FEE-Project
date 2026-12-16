import { useState, useMemo, useRef, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Header from '../components/common/Header';
import SearchHero from '../components/explore/SearchHero';
import CategoryGrid from '../components/explore/CategoryGrid';
import PopularCountries from '../components/explore/PopularCountries';
import HiddenGems from '../components/explore/HiddenGems';
import DestinationCarousel from '../components/explore/DestinationCarousel';
import FilterModal from '../components/explore/FilterModal';
import DestinationCard from '../components/explore/DestinationCard';
import { DESTINATIONS } from '../data/destinationsData';
import { searchDestination, KNOWN_GLOBAL_CITY_ALIASES } from '../services/destinationService';
import { useLanguage } from '../context/LanguageContext';
import '../styles/Explore.css';

const DESTINATIONS_PER_PAGE = 12;

export default function Explore() {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [searchParams] = useSearchParams();
  const searchInputRef = useRef(null);

  // Filter, Sort & Pagination States
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [selectedCountry, setSelectedCountry] = useState(null);
  const [sortBy, setSortBy] = useState('recommended');
  const [visibleCount, setVisibleCount] = useState(DESTINATIONS_PER_PAGE);
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [advancedFilters, setAdvancedFilters] = useState({
    country: null,
    maxBudget: 100000,
    weather: [],
    travelTypes: [],
    duration: []
  });

  const [dynamicDestination, setDynamicDestination] = useState(null);
  const [isSearchingDynamic, setIsSearchingDynamic] = useState(false);

  useEffect(() => {
    const q = searchParams.get('search');
    if (q !== null && q !== undefined) {
      setSearchQuery(q);
    }
  }, [searchParams]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // Calculate active filter count for badge
  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (advancedFilters.country) count++;
    if (advancedFilters.maxBudget < 100000) count++;
    if (advancedFilters.weather?.length > 0) count += advancedFilters.weather.length;
    if (advancedFilters.travelTypes?.length > 0) count += advancedFilters.travelTypes.length;
    if (advancedFilters.duration?.length > 0) count += advancedFilters.duration.length;
    return count;
  }, [advancedFilters]);

  // Dynamic Destination Filtering & Sorting
  const filteredDestinations = useMemo(() => {
    const matches = DESTINATIONS.filter((dest) => {
      // 1. Search Query Match
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const aliasTarget = KNOWN_GLOBAL_CITY_ALIASES?.[q];
        const matchesAlias = Boolean(
          aliasTarget && (
            dest.id.toLowerCase() === aliasTarget ||
            dest.country.toLowerCase() === aliasTarget ||
            dest.id.toLowerCase().startsWith(aliasTarget)
          )
        );
        const matchesName = dest.name.toLowerCase().includes(q);
        const matchesCountry = dest.country.toLowerCase().includes(q);
        const matchesTagline = dest.tagline?.toLowerCase().includes(q);
        const matchesDesc = dest.description?.toLowerCase().includes(q);
        if (!matchesAlias && !matchesName && !matchesCountry && !matchesTagline && !matchesDesc) {
          return false;
        }
      }

      // 2. Category Match
      if (selectedCategory && dest.category !== selectedCategory) {
        return false;
      }

      // 3. Country Quick Filter
      if (selectedCountry && dest.country.toLowerCase() !== selectedCountry.toLowerCase()) {
        return false;
      }

      // 4. Advanced Country Filter from Modal
      if (advancedFilters.country && dest.country.toLowerCase() !== advancedFilters.country.toLowerCase()) {
        return false;
      }

      // 5. Budget Filter
      if (advancedFilters.maxBudget && dest.budgetNum > advancedFilters.maxBudget) {
        return false;
      }

      // 6. Travel Type Filter
      if (advancedFilters.travelTypes?.length > 0) {
        const matchesType = advancedFilters.travelTypes.some(
          (typeItem) => dest.travelType?.toLowerCase() === typeItem.toLowerCase()
        );
        if (!matchesType) return false;
      }

      // 7. Duration Filter
      if (advancedFilters.duration?.length > 0) {
        const matchesDuration = advancedFilters.duration.includes(dest.duration);
        if (!matchesDuration) return false;
      }

      // 8. Weather Filter
      if (advancedFilters.weather?.length > 0) {
        const cond = (dest.weather?.condition || '').toLowerCase();
        const tempNum = Number.parseFloat(String(dest.weather?.temp || '').replace(/[^\d.-]/g, ''));
        const matchesWeather = advancedFilters.weather.some((w) => {
          if (w === 'sunny') return /sun|tropical|clear|warm|balmy|coastal|dry/.test(cond) || (!Number.isNaN(tempNum) && tempNum >= 26);
          if (w === 'cold') return /cold|snow|alpine|cool|winter|crisp|chill|freez/.test(cond) || (!Number.isNaN(tempNum) && tempNum <= 16);
          if (w === 'rainy') return /rain|monsoon|wet|shower|humid|mist/.test(cond);
          if (w === 'mild') return /mild|breez|gentle|pleasant|temperate|moderate/.test(cond) || (!Number.isNaN(tempNum) && tempNum > 16 && tempNum < 26);
          return true;
        });
        if (!matchesWeather) return false;
      }

      return true;
    });

    if (sortBy === 'rating') {
      return [...matches].sort((a, b) => (b.rating || 0) - (a.rating || 0));
    }
    if (sortBy === 'budgetLow') {
      return [...matches].sort((a, b) => (a.budgetNum || 0) - (b.budgetNum || 0));
    }
    if (sortBy === 'budgetHigh') {
      return [...matches].sort((a, b) => (b.budgetNum || 0) - (a.budgetNum || 0));
    }
    return matches;
  }, [searchQuery, selectedCategory, selectedCountry, advancedFilters, sortBy]);

  useEffect(() => {
    setVisibleCount(DESTINATIONS_PER_PAGE);
  }, [searchQuery, selectedCategory, selectedCountry, advancedFilters, sortBy]);

  const paginatedDestinations = useMemo(
    () => filteredDestinations.slice(0, visibleCount),
    [filteredDestinations, visibleCount]
  );

  // Dynamic Google Places + Gemini search when no local destination matches query
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed || trimmed.length < 2) {
      setDynamicDestination(null);
      setIsSearchingDynamic(false);
      return;
    }

    // If local destinations match, don't trigger dynamic search
    if (filteredDestinations.length > 0) {
      setDynamicDestination(null);
      setIsSearchingDynamic(false);
      return;
    }

    setIsSearchingDynamic(true);
    setDynamicDestination(null);
    let isCancelled = false;

    const timer = setTimeout(async () => {
      try {
        const result = await searchDestination(trimmed);
        if (!isCancelled) {
          setDynamicDestination(result);
        }
      } catch (_err) {
        if (!isCancelled) {
          setDynamicDestination(null);
        }
      } finally {
        if (!isCancelled) {
          setIsSearchingDynamic(false);
        }
      }
    }, 250);

    return () => {
      isCancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery, filteredDestinations.length]);

  // Subsets for clean layout
  const trendingList = useMemo(() => DESTINATIONS.filter((d) => d.isTrending), []);
  const hiddenGemsList = useMemo(() => DESTINATIONS.filter((d) => d.isHiddenGem).slice(0, 8), []);
  const recommendedList = useMemo(() => DESTINATIONS.filter((d) => d.isRecommended), []);

  // Is user actively filtering/searching (other than browsing full category)?
  const isSearchOrFilterActive = Boolean(
    searchQuery.trim() || 
    selectedCountry || 
    activeFilterCount > 0
  );

  const handleChipClick = (chip) => {
    setSearchQuery(chip);
    if (searchInputRef.current) {
      searchInputRef.current.focus();
    }
  };

  const handleSurpriseMe = () => {
    const randomIndex = Math.floor(Math.random() * DESTINATIONS.length);
    const randomDest = DESTINATIONS[randomIndex];
    navigate(`/destination/${randomDest.id}`);
  };

  const handleResetAllFilters = () => {
    setSearchQuery('');
    setSelectedCategory(null);
    setSelectedCountry(null);
    setDynamicDestination(null);
    setIsSearchingDynamic(false);
    setAdvancedFilters({
      country: null,
      maxBudget: 100000,
      weather: [],
      travelTypes: [],
      duration: []
    });
    if (searchParams.get('search')) {
      navigate('/explore', { replace: true });
    }
  };

  const renderSortSelect = () => (
    <select
      aria-label={t('Sort destinations')}
      value={sortBy}
      onChange={(e) => setSortBy(e.target.value)}
      className="btn-glass"
      style={{ padding: '6px 12px', fontSize: '12px', cursor: 'pointer', color: '#ffffff', backgroundColor: '#1a1f2e' }}
    >
      <option value="recommended" style={{ backgroundColor: '#161a26', color: '#ffffff' }}>{t('Recommended')}</option>
      <option value="rating" style={{ backgroundColor: '#161a26', color: '#ffffff' }}>{t('Top Rated')}</option>
      <option value="budgetLow" style={{ backgroundColor: '#161a26', color: '#ffffff' }}>{t('Budget: Low to High')}</option>
      <option value="budgetHigh" style={{ backgroundColor: '#161a26', color: '#ffffff' }}>{t('Budget: High to Low')}</option>
    </select>
  );

  const renderPaginatedGrid = () => (
    <>
      <div className="gems-grid">
        {paginatedDestinations.map((dest) => (
          <DestinationCard key={dest.id} destination={dest} isGem={dest.isHiddenGem} />
        ))}
      </div>
      {filteredDestinations.length > paginatedDestinations.length && (
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: '8px' }}>
          <button
            type="button"
            className="btn-glass"
            style={{ padding: '10px 22px', fontSize: '13.5px', fontWeight: 600 }}
            onClick={() => setVisibleCount((prev) => prev + DESTINATIONS_PER_PAGE)}
          >
            <i className="fa-solid fa-angles-down" style={{ marginRight: '8px' }}></i>
            <span>{t('Show More')} ({paginatedDestinations.length} / {filteredDestinations.length})</span>
          </button>
        </div>
      )}
    </>
  );

  return (
    <>
      {/* Shared Top-Right Header (Sun, Notifications, Purple Profile) */}
      <Header />

      <div className="explore-container">
        {/* 1. HERO + SEARCH SECTION */}
        <SearchHero
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          onOpenFilters={() => setIsFilterModalOpen(true)}
          activeFilterCount={activeFilterCount}
          onSurpriseMe={handleSurpriseMe}
          onChipClick={handleChipClick}
          searchInputRef={searchInputRef}
        />

        {/* DYNAMIC SEARCH & ADVANCED FILTER RESULTS (When search input or country/budget filter active) */}
        {isSearchOrFilterActive ? (
          <section key="search-results-section" className="search-results-section" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div className="filter-active-summary-bar">
              <div>
                <span>{t('explore.found', 'Found')} <strong>{filteredDestinations.length || (dynamicDestination ? 1 : 0)}</strong> {t('explore.destinationsMatching', 'destinations matching your criteria')}</span>
                {searchQuery && <span style={{ opacity: 0.8 }}> {t('for')} "{searchQuery}"</span>}
                {selectedCategory && <span style={{ opacity: 0.8 }}> {t('in')} {t(selectedCategory)}</span>}
                {selectedCountry && <span style={{ opacity: 0.8 }}> {t('in')} {t(selectedCountry)}</span>}
                {dynamicDestination && !filteredDestinations.length && <span style={{ color: '#38bdf8', marginLeft: '6px', fontSize: '12px' }}><i className="fa-solid fa-sparkles"></i> {t('Worldwide Verified')}</span>}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                {renderSortSelect()}
                <button
                  type="button"
                  className="btn-glass"
                  style={{ padding: '6px 14px', fontSize: '12px' }}
                  onClick={handleResetAllFilters}
                >
                  <i className="fa-solid fa-rotate-left"></i> {t('explore.resetAllFilters', 'Reset All Filters')}
                </button>
              </div>
            </div>

            {isSearchingDynamic ? (
              <div style={{ background: 'rgba(18, 26, 45, 0.6)', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: '20px', padding: '48px 24px', textAlign: 'center', backdropFilter: 'blur(16px)' }}>
                <i className="fa-solid fa-compass fa-spin" style={{ fontSize: '42px', color: '#a855f7', marginBottom: '16px' }}></i>
                <h3 style={{ fontFamily: 'var(--font-heading, inherit)', fontSize: '20px', color: '#ffffff', marginBottom: '8px' }}>
                  {t('Searching Global Destinations...')}
                </h3>
                <p style={{ color: '#8E93A1', fontSize: '14px', maxWidth: '420px', margin: '0 auto' }}>
                  {t('Connecting to Google Places and authentic photography for "{query}"', { query: searchQuery })}
                </p>
              </div>
            ) : filteredDestinations.length > 0 ? (
              renderPaginatedGrid()
            ) : dynamicDestination ? (
              <div className="gems-grid">
                <DestinationCard 
                  key={dynamicDestination.id} 
                  destination={dynamicDestination} 
                  aiTag={dynamicDestination.aiTag || t('Google Places Verified')}
                />
              </div>
            ) : (
              <div style={{ background: 'rgba(18, 26, 45, 0.6)', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: '20px', padding: '48px 24px', textAlign: 'center', backdropFilter: 'blur(16px)' }}>
                <i className="fa-solid fa-compass" style={{ fontSize: '42px', color: '#a855f7', marginBottom: '16px' }}></i>
                <h3 style={{ fontFamily: 'var(--font-heading, inherit)', fontSize: '22px', color: '#ffffff', marginBottom: '8px' }}>
                  {t('explore.noDestinationsFound', 'No Destinations Found')}
                </h3>
                <p style={{ color: '#8E93A1', fontSize: '14px', maxWidth: '440px', margin: '0 auto 20px' }}>
                  {t('explore.noDestinationsDesc', 'We couldn\'t find any destinations matching all selected filters. Try broadening your budget, weather or category preferences.')}
                </p>
                <button type="button" className="btn-primary" onClick={handleResetAllFilters}>
                  <span>{t('explore.clearAllFilters', 'Clear All Filters')}</span>
                </button>
              </div>
            )}
          </section>
        ) : (
          /* STANDARD EXPLORE FLOW WITH LIVE CATEGORY FILTERING */
          <>
            {/* 2. EXPLORE BY CATEGORY */}
            <CategoryGrid 
              selectedCategory={selectedCategory}
              onSelectCategory={(catId) => setSelectedCategory(catId)}
            />

            {/* If a category is selected, display all 28 destinations for that category */}
            {selectedCategory ? (
              <section key="category-results-view" className="category-results-view" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div className="filter-active-summary-bar" style={{ background: 'linear-gradient(135deg, rgba(106,76,255,0.2) 0%, rgba(56,189,248,0.15) 100%)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <i className="fa-solid fa-layer-group" style={{ color: '#a855f7' }}></i>
                    <span>{t('Showing all {count} destinations in {category}', { count: filteredDestinations.length, category: t(selectedCategory) })}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    {renderSortSelect()}
                    <button
                      type="button"
                      className="btn-glass"
                      style={{ padding: '6px 14px', fontSize: '12px' }}
                      onClick={() => setSelectedCategory(null)}
                    >
                      <i className="fa-solid fa-xmark"></i> {t('common.close', 'Close')} {t('explore.allCategories', 'Category')}
                    </button>
                  </div>
                </div>

                {renderPaginatedGrid()}
              </section>
            ) : null}

            {/* 3. TRENDING DESTINATIONS CAROUSEL */}
            <DestinationCarousel
              destinations={trendingList}
              badgeIcon="fa-fire-flame-curved"
              badgeIconStyle={{ color: '#f97316' }}
              badgeText={t('phrases.TRENDING NOW', 'TRENDING NOW')}
              title={t('phrases.POPULAR DESTINATIONS', 'POPULAR DESTINATIONS')}
              subtitle={t('phrases.trendingSubtitle', 'Places travellers are exploring right now across India & the globe (Auto-sliding).')}
              sectionClassName="trending-section"
              prevLabel="Previous destinations"
              nextLabel="Next destinations"
            />

            {/* 4. POPULAR COUNTRIES */}
            <PopularCountries 
              selectedCountry={selectedCountry}
              onSelectCountry={setSelectedCountry}
            />

            {/* 5. HIDDEN GEMS */}
            <HiddenGems destinations={hiddenGemsList} />

            {/* 6. RECOMMENDED FOR YOU */}
            <DestinationCarousel
              destinations={recommendedList}
              badgeIcon="fa-wand-magic-sparkles"
              badgeText={t('phrases.CURATED AI PICKS', 'CURATED AI PICKS')}
              title={`✨ ${t('phrases.RECOMMENDED FOR YOU', 'RECOMMENDED FOR YOU')}`}
              subtitle={t('phrases.recommendedSubtitle', 'Personalized destinations tailored to your travel vibes & affinity (Auto-sliding).')}
              sectionClassName="recommended-section"
              prevLabel="Previous recommended destinations"
              nextLabel="Next recommended destinations"
              useAiMatchTag
            />
          </>
        )}

        {/* FILTER MODAL */}
        <FilterModal
          isOpen={isFilterModalOpen}
          onClose={() => setIsFilterModalOpen(false)}
          filters={advancedFilters}
          onApplyFilters={(newFilters) => setAdvancedFilters(newFilters)}
          onResetFilters={handleResetAllFilters}
          matchingCount={filteredDestinations.length}
        />
      </div>
    </>
  );
}
