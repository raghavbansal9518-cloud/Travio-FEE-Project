import { useState, useMemo, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Header from '../components/common/Header';
import { useTravel } from '../context/TravelContext';
import { useLanguage } from '../context/LanguageContext';
import {
  FOOD_DESTINATIONS,
  getLoadedFoodDishes,
  loadFoodGuideDishes,
  filterFoodDishes
} from '../data/foodGuideData';

import FoodHero from '../components/foodGuide/FoodHero';
import FoodFilters from '../components/foodGuide/FoodFilters';
import FoodCard from '../components/foodGuide/FoodCard';
import DishDetailsModal from '../components/foodGuide/DishDetailsModal';
import FoodTrailWizard from '../components/foodGuide/FoodTrailWizard';
import SavedTrailsModal from '../components/foodGuide/SavedTrailsModal';
import FoodTrailView from '../components/foodGuide/FoodTrailView';

import '../styles/FoodGuide.css';

export default function FoodGuide() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast, toggleWishlist, isWishlisted } = useTravel();
  const { t } = useLanguage();

  // Active View Tab: 'dishes' | 'trails'
  const [activeView, setActiveView] = useState(() => {
    return searchParams.get('tab') === 'trails' ? 'trails' : 'dishes';
  });

  // Active Selected Destination (Default: Goa)
  const [currentDestination, setCurrentDestination] = useState(() => {
    const destParam = searchParams.get('destination');
    if (destParam) {
      const target = destParam.toLowerCase();
      const matched = FOOD_DESTINATIONS.find((d) => d.id.toLowerCase() === target) ||
        FOOD_DESTINATIONS.find((d) => d.name.toLowerCase() === target) ||
        FOOD_DESTINATIONS.find((d) => d.name.toLowerCase().includes(target));
      if (matched) return matched;
    }
    return FOOD_DESTINATIONS[0];
  });

  // Search & Filter States
  const [allDishes, setAllDishes] = useState(() => getLoadedFoodDishes());
  const [searchQuery, setSearchQuery] = useState('');
  const [dietFilter, setDietFilter] = useState('all');
  const [budgetFilter, setBudgetFilter] = useState('all');
  const [establishmentFilter, setEstablishmentFilter] = useState('all');
  const [minRating, setMinRating] = useState(0);
  const [mustTryOnly, setMustTryOnly] = useState(false);

  // Background fetch full food catalog (parsed off-thread via Response.json())
  useEffect(() => {
    let active = true;
    loadFoodGuideDishes().then((dishes) => {
      if (active && Array.isArray(dishes) && dishes.length > 0) {
        setAllDishes(dishes);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Modals & Panels
  const [selectedDishForModal, setSelectedDishForModal] = useState(null);
  const [isTrailWizardOpen, setIsTrailWizardOpen] = useState(false);
  const [trailWizardMode, setTrailWizardMode] = useState('templates'); // 'templates' | 'custom'
  const [trailWizardStep, setTrailWizardStep] = useState(1);
  const [editingSavedTrail, setEditingSavedTrail] = useState(null);
  const [isSavedTrailsOpen, setIsSavedTrailsOpen] = useState(false);

  // Distinct Handlers for Trail Planner vs Custom Trail Planner
  const handleOpenCustomTrailPlanner = () => {
    setEditingSavedTrail(null);
    setTrailWizardMode('custom');
    setTrailWizardStep(1);
    setIsTrailWizardOpen(true);
  };

  const handleOpenTrailPlanner = () => {
    setEditingSavedTrail(null);
    setTrailWizardMode('templates');
    setTrailWizardStep(1);
    setIsTrailWizardOpen(true);
  };

  // Plan & Reorder Trail: Opens directly into Step 3 with active trail stops ready to reorder!
  const handleOpenPlanAndReorder = () => {
    setEditingSavedTrail(null);
    setTrailWizardMode('custom');
    setTrailWizardStep(3);
    setIsTrailWizardOpen(true);
  };

  // Custom User Trail Dishes
  const [trailDishes, setTrailDishes] = useState([]);

  // Saved Trails Persistent State
  const [savedTrails, setSavedTrails] = useState(() => {
    try {
      const saved = localStorage.getItem('travio_saved_food_trails');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Persist saved trails
  useEffect(() => {
    try {
      localStorage.setItem('travio_saved_food_trails', JSON.stringify(savedTrails));
    } catch (e) {
      console.warn('Could not save food trails', e);
    }
  }, [savedTrails]);

  // Scroll to top on mount
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Sync destination if search param changes
  useEffect(() => {
    const destParam = searchParams.get('destination');
    if (destParam) {
      const target = destParam.toLowerCase();
      const matched = FOOD_DESTINATIONS.find((d) => d.id.toLowerCase() === target) ||
        FOOD_DESTINATIONS.find((d) => d.name.toLowerCase() === target) ||
        FOOD_DESTINATIONS.find((d) => d.name.toLowerCase().includes(target));
      if (matched && matched.id !== currentDestination.id) {
        setCurrentDestination(matched);
      }
    }
    const tabParam = searchParams.get('tab');
    if (tabParam === 'trails' || tabParam === 'trail') {
      setActiveView('trails');
    } else if (tabParam === 'dishes') {
      setActiveView('dishes');
    }
  }, [searchParams, currentDestination.id]);

  // Filtered dishes for current destination
  const filteredDishes = useMemo(() => {
    return filterFoodDishes({
      destinationId: currentDestination.id,
      query: searchQuery,
      diet: dietFilter,
      budget: budgetFilter,
      minRating,
      establishment: establishmentFilter,
      mustTryOnly,
      dishes: allDishes
    });
  }, [currentDestination, searchQuery, dietFilter, budgetFilter, minRating, establishmentFilter, mustTryOnly, allDishes]);

  // Total count for current destination
  const totalDestinationDishes = useMemo(() => {
    return allDishes.filter((d) => d.destinationId === currentDestination.id).length;
  }, [currentDestination, allDishes]);

  // Reset all filters
  const handleResetFilters = () => {
    setSearchQuery('');
    setDietFilter('all');
    setBudgetFilter('all');
    setEstablishmentFilter('all');
    setMinRating(0);
    setMustTryOnly(false);
  };

  // Toggle favourite using global TravelContext wishlist as single source of truth
  const handleToggleFavourite = (dish) => {
    const destInfo = FOOD_DESTINATIONS.find((d) => d.id === dish.destinationId);
    const countryName = destInfo?.country ? `${dish.destinationName}, ${destInfo.country}` : dish.destinationName;

    toggleWishlist({
      id: dish.id,
      name: dish.name,
      country: countryName,
      flag: destInfo?.flag || '🍲',
      rating: dish.rating || 4.8,
      reviews: `${dish.reviews || '500+'} foodies`,
      budgetStarting: `₹${dish.minPrice || 250}`,
      budgetNum: dish.minPrice || 250,
      cardImage: dish.image,
      heroImage: dish.image,
      tagline: `${dish.cuisine} • ${dish.establishment}`,
      category: 'food',
      itemType: 'food',
      tags: ['Culinary', dish.diet || 'Food'],
      status: 'saved'
    });
  };

  // Add / remove dish from active food trail
  const handleToggleDishInTrail = (dish) => {
    const exists = trailDishes.some((d) => d.id === dish.id);
    setTrailDishes((prev) => (
      exists ? prev.filter((d) => d.id !== dish.id) : [...prev, dish]
    ));
    if (exists) {
      showToast(t('Removed "{name}" from food trail', { name: t(dish.name) }), 'info');
    } else {
      showToast(t('Added "{name}" to Food Trail! 🗺️', { name: t(dish.name) }), 'success');
    }
  };

  // Save trail
  const handleSaveTrail = (newTrail) => {
    setSavedTrails((prev) => [newTrail, ...prev]);
    showToast(t('Saved "{name}" to your Food Journeys! ✨', { name: t(newTrail.name) }), 'success');
    setIsTrailWizardOpen(false);
  };

  // Delete saved trail
  const handleDeleteSavedTrail = (trailId) => {
    setSavedTrails((prev) => prev.filter((tItem) => tItem.id !== trailId));
    showToast(t('Food trail removed'), 'info');
  };

  // Navigate to existing map page with Trail Stops
  const handleOpenInMap = (stops, destination) => {
    if (!stops || stops.length === 0) {
      showToast(t('Please add at least one stop to view on map'), 'warning');
      return;
    }

    setIsTrailWizardOpen(false);

    const firstStop = stops[0];
    const mapLocation = {
      name: `${destination?.name || 'Destination'} Food Trail`,
      lat: firstStop.lat || destination?.coordinates?.lat || 15.2993,
      lon: firstStop.lng || destination?.coordinates?.lng || 74.1240
    };

    navigate('/geoweather', {
      state: {
        from: 'food-guide',
        trailName: `${destination?.name || 'Destination'} Food Trail`,
        trailStops: stops,
        location: mapLocation
      }
    });
  };

  // Navigate to map for a single restaurant
  const handleSeeOnMapSingle = (place, dish) => {
    navigate('/geoweather', {
      state: {
        from: 'food-guide',
        trailName: `${dish.name} @ ${place.name}`,
        trailStops: [
          {
            stopNumber: 1,
            dishName: dish.name,
            restaurantName: place.name,
            dishImage: dish.image,
            address: place.address || place.neighborhood,
            priceEstimate: `₹${dish.minPrice}`,
            lat: place.lat,
            lng: place.lng
          }
        ],
        location: {
          name: `${place.name}, ${dish.destinationName}`,
          lat: place.lat,
          lon: place.lng
        }
      }
    });
  };

  return (
    <div className="food-guide-page">
      {/* Top Header */}
      <Header />

      <div className="fg-container">
        {/* 1. HERO BANNER WITH DESTINATION SWITCHER */}
        <FoodHero
          currentDestination={currentDestination}
          onSelectDestination={(dest) => {
            setCurrentDestination(dest);
            handleResetFilters();
          }}
          onOpenTrailWizard={handleOpenTrailPlanner}
          onOpenCustomPlanner={handleOpenCustomTrailPlanner}
          onSwitchToTrailsView={() => {
            setActiveView('trails');
            setSearchParams((prev) => {
              const next = new URLSearchParams(prev);
              next.set('tab', 'trails');
              return next;
            }, { replace: true });
          }}
          dishCount={totalDestinationDishes}
        />

        {/* VIEW NAVIGATION TABS: DISHES vs FOOD TRAILS */}
        <div className="fg-view-toggle-strip" role="tablist" aria-label={t('Food Guide Views')}>
          <div className="fg-view-tabs">
            <button
              type="button"
              role="tab"
              aria-selected={activeView === 'dishes'}
              className={`fg-view-tab-btn ${activeView === 'dishes' ? 'active' : ''}`}
              onClick={() => {
                setActiveView('dishes');
                setSearchParams((prev) => {
                  const next = new URLSearchParams(prev);
                  next.set('tab', 'dishes');
                  return next;
                }, { replace: true });
              }}
            >
              <i className="fa-solid fa-utensils"></i>
              <span>{t('food.dishes', 'Iconic Dishes')}</span>
              <span className="fg-tab-count-badge">{totalDestinationDishes}</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeView === 'trails'}
              className={`fg-view-tab-btn ${activeView === 'trails' ? 'active' : ''}`}
              onClick={() => {
                setActiveView('trails');
                setSearchParams((prev) => {
                  const next = new URLSearchParams(prev);
                  next.set('tab', 'trails');
                  return next;
                }, { replace: true });
              }}
            >
              <i className="fa-solid fa-route"></i>
              <span>{t('food.trails', 'Curated Food Trails')}</span>
              <span className="fg-tab-sparkle-pill">✦ {t('phrases.Explore', 'Explore')}</span>
            </button>
          </div>
        </div>

        {/* CONDITIONAL VIEW RENDER */}
        {activeView === 'trails' ? (
          <FoodTrailView
            currentDestination={currentDestination}
            allDishes={allDishes}
            onOpenTrailWizard={handleOpenTrailPlanner}
            onOpenCustomPlanner={handleOpenCustomTrailPlanner}
            onOpenInMap={handleOpenInMap}
            onSaveTrail={handleSaveTrail}
            savedTrails={savedTrails}
            onOpenSavedTrails={() => setIsSavedTrailsOpen(true)}
          />
        ) : (
          <>
            {/* 2. SEARCH & FILTER CONTROLS */}
            <FoodFilters
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              dietFilter={dietFilter}
              onDietChange={setDietFilter}
              budgetFilter={budgetFilter}
              onBudgetChange={setBudgetFilter}
              establishmentFilter={establishmentFilter}
              onEstablishmentChange={setEstablishmentFilter}
              minRating={minRating}
              onMinRatingChange={setMinRating}
              mustTryOnly={mustTryOnly}
              onMustTryChange={setMustTryOnly}
              onResetFilters={handleResetFilters}
              onOpenTrailWizard={handleOpenTrailPlanner}
              onOpenCustomPlanner={handleOpenCustomTrailPlanner}
              onOpenSavedTrails={() => setIsSavedTrailsOpen(true)}
              onSwitchToTrailsView={() => {
                setActiveView('trails');
                setSearchParams((prev) => {
                  const next = new URLSearchParams(prev);
                  next.set('tab', 'trails');
                  return next;
                }, { replace: true });
              }}
              savedTrailsCount={savedTrails.length}
            />

            {/* 3. MUST TRY DISHES SECTION */}
            <section aria-label={t('Must Try Dishes in {name}', { name: t(currentDestination.name) })}>
              <div className="fg-section-header">
                <div className="fg-section-title-wrap">
                  <p className="eyebrow">{t('phrases.CURATED GASTRONOMY', 'CURATED GASTRONOMY')}</p>
                  <h2>{t('phrases.Must Try in', 'Must Try in')} {t(currentDestination.name)} {currentDestination.flag}</h2>
                  <p className="subtitle">
                    {t('phrases.foodSubtitle', 'Iconic dishes and legendary local spots you simply cannot miss!')}
                  </p>
                </div>
                <div className="fg-results-count">
                  {t('phrases.Showing', 'Showing')} <strong>{filteredDishes.length}</strong> {filteredDishes.length === 1 ? t('phrases.dish', 'dish') : t('phrases.dishes', 'dishes')}
                </div>
              </div>

              {filteredDishes.length > 0 ? (
                <div className="fg-dish-grid">
                  {filteredDishes.map((dish) => {
                    const isFav = isWishlisted(dish.id);
                    const isInTrail = trailDishes.some((d) => d.id === dish.id);
                    return (
                      <FoodCard
                        key={dish.id}
                        dish={dish}
                        isFavourited={isFav}
                        onToggleFavourite={handleToggleFavourite}
                        onViewDetails={(d) => setSelectedDishForModal(d)}
                        onAddToTrail={handleToggleDishInTrail}
                        isInTrail={isInTrail}
                      />
                    );
                  })}
                </div>
              ) : (
                <div className="fg-empty-state">
                  <i className="fa-solid fa-utensils fg-empty-icon"></i>
                  <h3>{t('phrases.No dishes match your selected filters', 'No dishes match your selected filters')}</h3>
                  <p>
                    {t('Try adjusting your budget, spice, or dietary preferences to explore more local culinary treats in {name}.', { name: t(currentDestination.name) })}
                  </p>
                  <button
                    type="button"
                    className="btn-launch-trail"
                    onClick={handleResetFilters}
                  >
                    {t('phrases.Reset All Filters', 'Reset All Filters')}
                  </button>
                </div>
              )}
            </section>
          </>
        )}

        {/* 4. SIGNATURE FEATURE FOOTER STRIP */}
        <div className="fg-feature-strip">
          <div className="fg-feature-item">
            <div className="fg-feature-icon">
              <i className="fa-solid fa-wand-magic-sparkles"></i>
            </div>
            <div className="fg-feature-text">
              <strong>{t('Personalised Food Trail')}</strong>
              <p>{t('Custom multi-stop itineraries mapped in the optimal order.')}</p>
            </div>
          </div>

          <div className="fg-feature-item">
            <div className="fg-feature-icon">
              <i className="fa-solid fa-map-location-dot"></i>
            </div>
            <div className="fg-feature-text">
              <strong>{t('Interactive Map Integration')}</strong>
              <p>{t("Plot restaurants directly on Travio's live geographic map.")}</p>
            </div>
          </div>

          <div className="fg-feature-item">
            <div className="fg-feature-icon">
              <i className="fa-solid fa-certificate"></i>
            </div>
            <div className="fg-feature-text">
              <strong>{t('Authentic Local Recipes')}</strong>
              <p>{t('Centuries of regional heritage verified with exact coordinates.')}</p>
            </div>
          </div>

          <div className="fg-feature-item">
            <div className="fg-feature-icon">
              <i className="fa-solid fa-bookmark"></i>
            </div>
            <div className="fg-feature-text">
              <strong>{t('Saved Food Journeys')}</strong>
              <p>{t('Save and revisit customized culinary trails across visits.')}</p>
            </div>
          </div>
        </div>
      </div>

      {/* FLOATING ACTIVE FOOD TRAIL BAR */}
      {trailDishes.length > 0 && (
        <aside className="fg-floating-trail-bar" role="region" aria-label={t('Active Food Trail')}>
          <div className="fg-trail-bar-left">
            <div className="fg-trail-indicator">
              <span className="trail-pulse-dot"></span>
              <span className="material-symbols-rounded" style={{ color: '#E9D5FF' }}>restaurant</span>
            </div>
            <div className="fg-trail-bar-info">
              <div className="fg-trail-bar-title">
                <strong>{t('{name} Food Trail', { name: t(currentDestination.name) })}</strong>
                <span className="fg-trail-count-badge">
                  {trailDishes.length === 1
                    ? t('{count} Dish Selected', { count: trailDishes.length })
                    : t('{count} Dishes Selected', { count: trailDishes.length })}
                </span>
                <span className="fg-trail-budget-pill">
                  {t('Est.')} ₹{trailDishes.reduce((acc, d) => acc + (d.minPrice || 250), 0)}
                </span>
              </div>
              <div className="fg-trail-chips-preview">
                {trailDishes.map((dish, i) => (
                  <span key={dish.id} className="fg-trail-dish-chip">
                    <span className="chip-num">{i + 1}</span>
                    <span className="chip-name">{t(dish.name)}</span>
                    <button
                      type="button"
                      className="chip-remove"
                      onClick={() => handleToggleDishInTrail(dish)}
                      title={t('Remove {name} from trail', { name: t(dish.name) })}
                    >✕</button>
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="fg-trail-bar-actions">
            <button
              type="button"
              className="btn-trail-plan-action"
              onClick={handleOpenPlanAndReorder}
            >
              <i className="fa-solid fa-wand-magic-sparkles"></i>
              <span>{t('Plan & Reorder Trail')}</span>
            </button>

            <button
              type="button"
              className="btn-trail-direct-map"
              onClick={() => {
                const stops = trailDishes.map((d, i) => {
                  const p = d.recommendedPlaces?.[0] || {
                    name: `${d.destinationName} Heritage Spot`,
                    address: d.destinationName,
                    lat: currentDestination.coordinates?.lat || 20.5937,
                    lng: currentDestination.coordinates?.lng || 78.9629
                  };
                  return {
                    stopNumber: i + 1,
                    dishName: d.name,
                    restaurantName: p.name,
                    dishImage: d.image,
                    address: p.address,
                    priceEstimate: `₹${d.minPrice}`,
                    lat: p.lat,
                    lng: p.lng
                  };
                });
                handleOpenInMap(stops, currentDestination);
              }}
            >
              <i className="fa-solid fa-map-location-dot"></i>
              <span>{t('Launch in Map')}</span>
            </button>

            <button
              type="button"
              className="btn-trail-clear-action"
              onClick={() => {
                setTrailDishes([]);
                showToast(t('Cleared active food trail'), 'info');
              }}
              title={t('Clear current trail selection')}
            >
              {t('Clear')}
            </button>
          </div>
        </aside>
      )}

      {/* 5. DISH DETAILS MODAL */}
      {selectedDishForModal && (
        <DishDetailsModal
          dish={selectedDishForModal}
          onClose={() => setSelectedDishForModal(null)}
          isFavourited={isWishlisted(selectedDishForModal.id)}
          onToggleFavourite={handleToggleFavourite}
          onAddToTrail={handleToggleDishInTrail}
          isInTrail={trailDishes.some((d) => d.id === selectedDishForModal.id)}
          onSeeOnMap={handleSeeOnMapSingle}
        />
      )}

      {/* 6. THREE-STEP FOOD TRAIL WIZARD */}
      {isTrailWizardOpen && (
        <FoodTrailWizard
          isOpen={isTrailWizardOpen}
          onClose={() => {
            setIsTrailWizardOpen(false);
            setEditingSavedTrail(null);
          }}
          currentDestination={currentDestination}
          allDishes={allDishes}
          trailDishes={trailDishes}
          onUpdateTrailDishes={(updated) => setTrailDishes(updated)}
          onRemoveFromTrail={handleToggleDishInTrail}
          onOpenInMap={handleOpenInMap}
          onSaveTrail={handleSaveTrail}
          initialMode={trailWizardMode}
          initialStep={trailWizardStep}
          initialTrail={editingSavedTrail}
        />
      )}

      {/* 7. SAVED TRAILS MODAL */}
      <SavedTrailsModal
        isOpen={isSavedTrailsOpen}
        onClose={() => setIsSavedTrailsOpen(false)}
        savedTrails={savedTrails}
        onOpenTrail={(trail) => {
          const matchedDest = FOOD_DESTINATIONS.find((d) => d.id === trail.destinationId);
          if (matchedDest) setCurrentDestination(matchedDest);
          setEditingSavedTrail(trail);
          setTrailWizardMode('custom');
          setTrailWizardStep(3);
          setIsSavedTrailsOpen(false);
          setIsTrailWizardOpen(true);
        }}
        onDeleteTrail={handleDeleteSavedTrail}
        onOpenInMap={handleOpenInMap}
      />
    </div>
  );
}
