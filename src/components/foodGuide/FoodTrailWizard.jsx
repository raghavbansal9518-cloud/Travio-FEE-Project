import { useState, useMemo, useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { getTrailTemplates, getLoadedFoodDishes, FALLBACK_FOOD_IMG } from '../../data/foodGuideData';

export default function FoodTrailWizard({
  isOpen,
  onClose,
  currentDestination,
  allDishes,
  trailDishes = [],
  onUpdateTrailDishes,
  onOpenInMap,
  onSaveTrail,
  initialMode = 'templates',
  initialStep = 1,
  initialTrail = null
}) {
  const { t, formatDate } = useLanguage();
  const [step, setStep] = useState(initialStep);
  const [activeTab, setActiveTab] = useState(initialMode === 'custom' ? 'custom' : 'templates');
  const [selectedTemplateId, setSelectedTemplateId] = useState(null);
  const [validationError, setValidationError] = useState('');
  const [isSavedSuccess, setIsSavedSuccess] = useState(false);
  const [customDietFilter, setCustomDietFilter] = useState('all'); // 'all', 'Veg', 'Non-Veg'

  const [customSelectedDishIds, setCustomSelectedDishIds] = useState(() =>
    trailDishes.map((d) => d.id)
  );

  const dishesSource = useMemo(() => (
    Array.isArray(allDishes) && allDishes.length > 0 ? allDishes : getLoadedFoodDishes()
  ), [allDishes]);

  // Curated templates for destination
  const availableTemplates = useMemo(() => {
    return getTrailTemplates(currentDestination?.id || 'goa', dishesSource);
  }, [currentDestination, dishesSource]);

  // Destination specific dishes for custom picker
  const destinationDishes = useMemo(() => {
    const target = (currentDestination?.id || 'goa').toLowerCase();
    return dishesSource.filter((d) => d.destinationId.toLowerCase() === target);
  }, [currentDestination, dishesSource]);

  // Sync dishes and modes whenever modal opens or initialMode / initialStep changes
  useEffect(() => {
    if (isOpen) {
      setStep(initialStep || 1);
      setValidationError('');
      setIsSavedSuccess(false);

      if (initialTrail && Array.isArray(initialTrail.stops) && initialTrail.stops.length > 0) {
        setActiveTab('custom');
        setStops(initialTrail.stops);
        setCustomSelectedDishIds(initialTrail.stops.map((s) => s.dishId).filter(Boolean));
        setStep(3);
        return;
      }

      if (initialMode === 'custom') {
        setActiveTab('custom');
        const dishIds = trailDishes && trailDishes.length > 0
          ? trailDishes.map((d) => d.id)
          : [];
        setCustomSelectedDishIds(dishIds);

        // If opened directly into Step 3 (Plan & Reorder) with active trail dishes
        if (initialStep === 3 && trailDishes && trailDishes.length > 0) {
          const mealTimes = ['10:00 AM', '1:00 PM', '4:30 PM', '7:30 PM', '9:45 PM'];
          const generatedStops = trailDishes.map((dish, index) => {
            const place = dish.recommendedPlaces && dish.recommendedPlaces[0]
              ? dish.recommendedPlaces[0]
              : {
                  name: `${dish.destinationName} Heritage Kitchen`,
                  neighborhood: dish.destinationName,
                  address: `${dish.destinationName} Central Street`,
                  distanceKm: 2.1,
                  lat: currentDestination?.coordinates?.lat || 15.2993,
                  lng: currentDestination?.coordinates?.lng || 74.1240
                };
            return {
              stopNumber: index + 1,
              dishName: dish.name,
              restaurantName: place.name,
              dishId: dish.id,
              dishImage: dish.image || FALLBACK_FOOD_IMG,
              neighborhood: place.neighborhood || place.address,
              address: place.address,
              mealType: dish.meal,
              suggestedTime: mealTimes[index % mealTimes.length],
              priceEstimate: `₹${dish.minPrice + 50}`,
              distanceToNext: index < trailDishes.length - 1 ? `${(1.2 + index * 0.8).toFixed(1)} km (10 min drive)` : 'End of Trail',
              lat: place.lat,
              lng: place.lng,
              notes: place.highlight || `Famous for authentic ${dish.name}`
            };
          });
          setStops(generatedStops);
        }
      } else {
        setActiveTab('templates');
        if (trailDishes && trailDishes.length > 0) {
          setCustomSelectedDishIds(trailDishes.map((d) => d.id));
        }
        if (availableTemplates.length > 0) {
          setSelectedTemplateId(availableTemplates[0].id);
          setStops(JSON.parse(JSON.stringify(availableTemplates[0].stops)));
        }
      }
    }
  }, [isOpen, initialMode, initialStep, currentDestination, initialTrail, availableTemplates, trailDishes]);

  // Step 2 Preferences
  const [preferences, setPreferences] = useState({
    diet: 'all', // 'all', 'Veg', 'Non-Veg'
    maxBudget: 2000,
    stopCount: 4,
    mealPeriod: 'Lunch & Dinner', // 'Morning', 'Lunch', 'Lunch & Dinner', 'Late Night'
    transport: 'driving' // 'walking', 'driving'
  });

  // Step 3 Itinerary Stops state
  const [stops, setStops] = useState(() => {
    if (initialStep === 3 && trailDishes && trailDishes.length > 0) {
      const mealTimes = ['10:00 AM', '1:00 PM', '4:30 PM', '7:30 PM', '9:45 PM'];
      return trailDishes.map((dish, index) => {
        const place = dish.recommendedPlaces && dish.recommendedPlaces[0]
          ? dish.recommendedPlaces[0]
          : {
              name: `${dish.destinationName} Heritage Kitchen`,
              neighborhood: dish.destinationName,
              address: `${dish.destinationName} Central Street`,
              distanceKm: 2.1,
              lat: currentDestination?.coordinates?.lat || 15.2993,
              lng: currentDestination?.coordinates?.lng || 74.1240
            };
        return {
          stopNumber: index + 1,
          dishName: dish.name,
          restaurantName: place.name,
          dishId: dish.id,
          dishImage: dish.image || FALLBACK_FOOD_IMG,
          neighborhood: place.neighborhood || place.address,
          address: place.address,
          mealType: dish.meal,
          suggestedTime: mealTimes[index % mealTimes.length],
          priceEstimate: `₹${dish.minPrice + 50}`,
          distanceToNext: index < trailDishes.length - 1 ? `${(1.2 + index * 0.8).toFixed(1)} km (10 min drive)` : 'End of Trail',
          lat: place.lat,
          lng: place.lng,
          notes: place.highlight || `Famous for authentic ${dish.name}`
        };
      });
    }
    return [];
  });

  // Computed summary (hooks called unconditionally on every render)
  const summaryBudget = useMemo(() => {
    return stops.reduce((acc, stop) => {
      const num = parseInt(String(stop.priceEstimate).replace(/\D/g, ''), 10) || 300;
      return acc + num;
    }, 0);
  }, [stops]);

  const summaryDistance = useMemo(() => {
    return (stops.length * 2.4).toFixed(1);
  }, [stops]);

  const summaryDuration = useMemo(() => {
    return `${Math.max(2, Math.round(stops.length * 1.25))}–${Math.max(3, Math.round(stops.length * 1.5))} hrs`;
  }, [stops]);

  // Handle selecting a pre-built template
  const handleSelectTemplate = (template) => {
    setSelectedTemplateId(template.id);
    setValidationError('');
    const dishIds = template.stops.map((s) => s.dishId).filter(Boolean);
    setCustomSelectedDishIds(dishIds);
    setStops(JSON.parse(JSON.stringify(template.stops)));
  };

  // Toggle dish in custom picker and sync to active trail
  const handleToggleCustomDish = (dishId) => {
    setSelectedTemplateId(null);
    setValidationError('');
    setCustomSelectedDishIds((prev) => {
      const next = prev.includes(dishId) ? prev.filter((id) => id !== dishId) : [...prev, dishId];
      if (onUpdateTrailDishes) {
        const nextDishes = next.map((id) => dishesSource.find((d) => d.id === id)).filter(Boolean);
        onUpdateTrailDishes(nextDishes);
      }
      return next;
    });
  };

  // Proceed to Step 2 with strict validation
  const handleProceedToStep2 = () => {
    if (activeTab === 'custom') {
      if (!customSelectedDishIds || customSelectedDishIds.length === 0) {
        setValidationError(t('Please select at least 1 dish (recommended 2–6) to build your custom trail.'));
        return;
      }
      setPreferences((prev) => ({
        ...prev,
        stopCount: Math.max(2, Math.min(6, customSelectedDishIds.length))
      }));
    } else {
      if (!selectedTemplateId && availableTemplates.length > 0) {
        handleSelectTemplate(availableTemplates[0]);
      }
    }
    setValidationError('');
    setStep(2);
  };

  // Build / update itinerary for Step 3 applying diet, meal period, and budget preferences
  const handleBuildTrailItinerary = () => {
    const parsePrice = (val) => Number.parseInt(String(val || '').replace(/[^\d]/g, ''), 10) || 250;
    const matchesMealPeriod = (mealText = '') => {
      const m = mealText.toLowerCase();
      if (preferences.mealPeriod === 'Morning') return /breakfast|morning|brunch|tea|snack/.test(m);
      if (preferences.mealPeriod === 'Lunch') return /lunch|midday|all day/.test(m);
      if (preferences.mealPeriod === 'Late Night') return /dinner|night|evening|dessert|snack/.test(m);
      return true; // 'Lunch & Dinner'
    };
    const fitWithinBudget = (items, getCost) => {
      let runningTotal = 0;
      const picked = [];
      for (const item of items) {
        const cost = getCost(item);
        if (picked.length === 0 || runningTotal + cost <= preferences.maxBudget) {
          picked.push(item);
          runningTotal += cost;
        }
      }
      return picked;
    };

    // If a template was selected and stops exist, apply preferences to refine
    if (activeTab === 'templates' && selectedTemplateId) {
      const template = availableTemplates.find((t) => t.id === selectedTemplateId);
      if (template && template.stops.length > 0) {
        let refinedStops = [...template.stops];
        if (preferences.diet !== 'all') {
          refinedStops = refinedStops.filter((s) => {
            const dish = dishesSource.find((d) => d.id === s.dishId);
            return dish ? dish.diet.toLowerCase() === preferences.diet.toLowerCase() : true;
          });
        }
        const mealMatched = refinedStops.filter((s) => matchesMealPeriod(s.mealType));
        if (mealMatched.length > 0) refinedStops = mealMatched;
        if (refinedStops.length === 0) refinedStops = [...template.stops];

        refinedStops = fitWithinBudget(refinedStops, (s) => parsePrice(s.priceEstimate))
          .slice(0, preferences.stopCount)
          .map((s, idx) => ({ ...s, stopNumber: idx + 1 }));
        setStops(refinedStops);
        setStep(3);
        return;
      }
    }

    // Otherwise build dynamically from selected dish IDs in the exact user-selected order
    const chosenDishes = customSelectedDishIds
      .map((id) => dishesSource.find((d) => d.id === id))
      .filter(Boolean);

    let dishesToUse = chosenDishes.length > 0 ? chosenDishes : destinationDishes;
    if (chosenDishes.length === 0) {
      if (preferences.diet !== 'all') {
        const dietMatched = dishesToUse.filter((d) => d.diet.toLowerCase() === preferences.diet.toLowerCase());
        if (dietMatched.length > 0) dishesToUse = dietMatched;
      }
      const periodMatched = dishesToUse.filter((d) => matchesMealPeriod(d.meal));
      if (periodMatched.length > 0) dishesToUse = periodMatched;
      dishesToUse = fitWithinBudget(dishesToUse, (d) => (d.minPrice || 250) + 50);
    }

    const stopLimit = activeTab === 'custom' && chosenDishes.length > 0
      ? chosenDishes.length
      : Math.min(preferences.stopCount || 4, dishesToUse.length);

    const periodTimesMap = {
      Morning: ['08:30 AM', '10:00 AM', '11:30 AM', '01:00 PM', '03:00 PM'],
      Lunch: ['12:00 PM', '01:15 PM', '02:30 PM', '04:00 PM', '05:30 PM'],
      'Lunch & Dinner': ['12:30 PM', '04:00 PM', '07:00 PM', '08:30 PM', '09:45 PM'],
      'Late Night': ['07:30 PM', '08:45 PM', '10:00 PM', '11:15 PM', '12:15 AM']
    };
    const mealTimes = periodTimesMap[preferences.mealPeriod] || periodTimesMap['Lunch & Dinner'];

    const generatedStops = dishesToUse.slice(0, stopLimit).map((dish, index) => {
      const place = dish.recommendedPlaces && dish.recommendedPlaces[0]
        ? dish.recommendedPlaces[0]
        : {
            name: `${dish.destinationName} Heritage Kitchen`,
            neighborhood: dish.destinationName,
            address: `${dish.destinationName} Central Bazaar`,
            distanceKm: 2.1,
            lat: currentDestination?.coordinates?.lat || 15.2993,
            lng: currentDestination?.coordinates?.lng || 74.1240
          };

      return {
        stopNumber: index + 1,
        dishName: dish.name,
        restaurantName: place.name,
        dishId: dish.id,
        dishImage: dish.image || FALLBACK_FOOD_IMG,
        neighborhood: place.neighborhood || place.address,
        address: place.address,
        mealType: dish.meal,
        suggestedTime: mealTimes[index % mealTimes.length],
        priceEstimate: `₹${dish.minPrice + 50}`,
        distanceToNext: index < Math.min(stopLimit, dishesToUse.length) - 1 ? `${(1.2 + index * 0.8).toFixed(1)} km (${10 + index * 5} min ${preferences.transport})` : 'End of Trail',
        lat: place.lat,
        lng: place.lng,
        notes: place.highlight || `Famous for authentic ${dish.name}`
      };
    });

    setStops(generatedStops);
    setStep(3);
  };

  // Reordering stops in Step 3
  const handleMoveStop = (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= stops.length) return;
    const newStops = [...stops];
    const [moved] = newStops.splice(index, 1);
    newStops.splice(targetIndex, 0, moved);
    // Renumber stops
    const renumbered = newStops.map((stop, idx) => ({
      ...stop,
      stopNumber: idx + 1,
      distanceToNext: idx < newStops.length - 1 ? `${(1.2 + idx * 0.7).toFixed(1)} km` : 'End of Trail'
    }));
    setStops(renumbered);
    if (onUpdateTrailDishes && activeTab === 'custom') {
      const updatedDishes = renumbered.map((s) => dishesSource.find((d) => d.id === s.dishId)).filter(Boolean);
      onUpdateTrailDishes(updatedDishes);
    }
  };

  // Delete stop in Step 3
  const handleDeleteStop = (index) => {
    if (stops.length <= 1) return;
    const filtered = stops.filter((_, idx) => idx !== index);
    const renumbered = filtered.map((stop, idx) => ({
      ...stop,
      stopNumber: idx + 1,
      distanceToNext: idx < filtered.length - 1 ? `${(1.2 + idx * 0.7).toFixed(1)} km` : 'End of Trail'
    }));
    setStops(renumbered);
    if (onUpdateTrailDishes && activeTab === 'custom') {
      const updatedDishes = renumbered.map((s) => dishesSource.find((d) => d.id === s.dishId)).filter(Boolean);
      onUpdateTrailDishes(updatedDishes);
    }
    setCustomSelectedDishIds(renumbered.map((s) => s.dishId).filter(Boolean));
  };

  if (!isOpen) return null;

  return (
    <div className="fg-trail-overlay" onClick={onClose}>
      <div 
        className="fg-trail-modal" 
        onClick={(e) => e.stopPropagation()} 
        role="dialog" 
        aria-modal="true"
      >
        {/* Wizard Header */}
        <div className="fg-wizard-header">
          <div className="fg-wizard-title-block">
            <h2>
              <span className="trail-sparkle">✦</span>
              <span>{t('Food Trail Planner')}</span>
            </h2>
            <p>
              {t('Your personalised culinary journey in {name}. Pick dishes & we’ll map the optimal route.', { name: t(currentDestination?.name || 'Goa') })}
            </p>
          </div>

          {/* 3 Steps Progress Tracker */}
          <div className="fg-step-tracker">
            <div 
              className="fg-step-dot-wrap" 
              style={{ cursor: 'pointer' }}
              onClick={() => setStep(1)}
              title={t('Go to Step 1: Choose Dishes')}
            >
              <span className={`fg-step-num ${step === 1 ? 'active' : step > 1 ? 'completed' : ''}`}>
                {step > 1 ? '✓' : '1'}
              </span>
              <span className={`fg-step-label ${step === 1 ? 'active' : ''}`}>{t('Choose Dishes')}</span>
            </div>

            <span className={`fg-step-line ${step >= 2 ? 'active' : ''}`}></span>

            <div 
              className="fg-step-dot-wrap" 
              style={{ cursor: (customSelectedDishIds.length > 0 || selectedTemplateId) ? 'pointer' : 'default' }}
              onClick={() => {
                if (customSelectedDishIds.length > 0 || selectedTemplateId) {
                  setStep(2);
                }
              }}
              title={t('Go to Step 2: Preferences')}
            >
              <span className={`fg-step-num ${step === 2 ? 'active' : step > 2 ? 'completed' : ''}`}>
                {step > 2 ? '✓' : '2'}
              </span>
              <span className={`fg-step-label ${step === 2 ? 'active' : ''}`}>{t('Preferences')}</span>
            </div>

            <span className={`fg-step-line ${step === 3 ? 'active' : ''}`}></span>

            <div 
              className="fg-step-dot-wrap" 
              style={{ cursor: stops.length > 0 ? 'pointer' : 'default' }}
              onClick={() => {
                if (stops.length > 0) {
                  setStep(3);
                } else if (customSelectedDishIds.length > 0 || selectedTemplateId) {
                  handleBuildTrailItinerary();
                }
              }}
              title={t('Go to Step 3: Your Trail & Reorder')}
            >
              <span className={`fg-step-num ${step === 3 ? 'active' : ''}`}>
                3
              </span>
              <span className={`fg-step-label ${step === 3 ? 'active' : ''}`}>{t('Your Trail')}</span>
            </div>
          </div>

          <button
            type="button"
            className="fg-modal-close"
            style={{ position: 'static' }}
            onClick={onClose}
            title={t('Close Food Trail')}
          >
            ✕
          </button>
        </div>

        {/* Wizard Body */}
        <div className="fg-wizard-body">
          {/* STEP 1: CHOOSE DISHES & TEMPLATES */}
          {step === 1 && (
            <div>
              {/* Mode Selection Switcher */}
              <div className="fg-wizard-mode-tabs" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'templates'}
                  className={`fg-mode-tab-btn ${activeTab === 'templates' ? 'active' : ''}`}
                  onClick={() => {
                    setActiveTab('templates');
                    setValidationError('');
                  }}
                >
                  <i className="fa-solid fa-layer-group"></i>
                  <span>{t('Curated Templates')} ({availableTemplates.length})</span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'custom'}
                  className={`fg-mode-tab-btn ${activeTab === 'custom' ? 'active' : ''}`}
                  onClick={() => {
                    setActiveTab('custom');
                    setSelectedTemplateId(null);
                    setValidationError('');
                    if (customSelectedDishIds.length === 0 && destinationDishes.length > 0) {
                      setCustomSelectedDishIds(destinationDishes.slice(0, 3).map((d) => d.id));
                    }
                  }}
                >
                  <i className="fa-solid fa-wand-magic-sparkles"></i>
                  <span>{t('Custom Trail Builder')} ({customSelectedDishIds.length} {t('Picked')})</span>
                </button>
              </div>

              {/* Validation Error Message */}
              {validationError && (
                <div className="fg-wizard-error-banner" role="alert">
                  <i className="fa-solid fa-circle-exclamation"></i>
                  <span>{validationError}</span>
                </div>
              )}

              {/* TAB 1: CURATED TEMPLATES */}
              {activeTab === 'templates' && (
                <div>
                  <p className="fg-step-intro-text">
                    {t('Choose a signature chef-curated culinary route in {name}.', { name: t(currentDestination?.name || 'Goa') })}
                  </p>

                  <div className="fg-template-cards-grid">
                    {availableTemplates.map((template) => {
                      const isSelected = selectedTemplateId === template.id;
                      return (
                        <div
                          key={template.id}
                          className={`fg-template-card ${isSelected ? 'selected' : ''}`}
                          onClick={() => handleSelectTemplate(template)}
                        >
                          <div className="fg-tpl-img-box">
                            <img
                              src={template.heroImage || FALLBACK_FOOD_IMG}
                              alt={t(template.name)}
                              onError={(e) => {
                                e.currentTarget.onerror = null;
                                e.currentTarget.src = FALLBACK_FOOD_IMG;
                              }}
                            />
                            <span className="fg-tpl-tag">{t(template.tagline)}</span>
                          </div>
                          <div className="fg-tpl-body">
                            <h4>{t(template.name)}</h4>
                            <p>{t(template.tagline)}</p>
                            <div className="fg-tpl-meta">
                              <span>📍 {t('{count} Stops', { count: template.totalStops })}</span>
                              <span>⏳ {t(template.estimatedHours)}</span>
                              <span style={{ color: '#34D399', fontWeight: 700 }}>
                                ₹{template.totalBudget}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB 2: CUSTOM DISH SELECTOR */}
              {activeTab === 'custom' && (
                <div className="fg-custom-picker-section">
                  <div className="fg-custom-picker-header">
                    <div>
                      <h4>{t('Select Dishes for Your Custom Trail in')} {t(currentDestination?.name)}</h4>
                      <small style={{ color: 'var(--fg-text-muted)' }}>
                        {t('Click dishes to add or remove')} ({customSelectedDishIds.length} {t('selected')})
                      </small>
                    </div>

                    {/* Quick Filters inside custom picker */}
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      <button
                        type="button"
                        className={`fg-filter-chip ${customDietFilter === 'all' ? 'active' : ''}`}
                        style={{ padding: '4px 10px', fontSize: '11px' }}
                        onClick={() => setCustomDietFilter('all')}
                      >
                        {t('All')} ({destinationDishes.length})
                      </button>
                      <button
                        type="button"
                        className={`fg-filter-chip ${customDietFilter === 'Veg' ? 'active-diet-veg' : ''}`}
                        style={{ padding: '4px 10px', fontSize: '11px' }}
                        onClick={() => setCustomDietFilter('Veg')}
                      >
                        ● {t('phrases.Veg', 'Veg')}
                      </button>
                      <button
                        type="button"
                        className={`fg-filter-chip ${customDietFilter === 'Non-Veg' ? 'active-diet-nonveg' : ''}`}
                        style={{ padding: '4px 10px', fontSize: '11px' }}
                        onClick={() => setCustomDietFilter('Non-Veg')}
                      >
                        ● {t('phrases.Non-Veg', 'Non-Veg')}
                      </button>
                    </div>
                  </div>

                  <div className="fg-dish-selector-grid">
                    {destinationDishes
                      .filter((d) => customDietFilter === 'all' || d.diet.toLowerCase() === customDietFilter.toLowerCase())
                      .map((dish) => {
                        const isPicked = customSelectedDishIds.includes(dish.id);
                        return (
                          <div
                            key={dish.id}
                            className={`fg-dish-select-item ${isPicked ? 'selected' : ''}`}
                            onClick={() => handleToggleCustomDish(dish.id)}
                          >
                            <img
                              src={dish.image || FALLBACK_FOOD_IMG}
                              alt={t(dish.name)}
                              onError={(e) => {
                                e.currentTarget.onerror = null;
                                e.currentTarget.src = FALLBACK_FOOD_IMG;
                              }}
                            />
                            <div className="fg-dish-select-meta">
                              <strong>{t(dish.name)}</strong>
                              <small>
                                {t(dish.diet)} • ₹{dish.minPrice} • {t(dish.establishment)}
                              </small>
                            </div>
                            <div style={{ marginLeft: 'auto', color: isPicked ? '#C084FC' : 'var(--fg-text-muted)' }}>
                              <i className={`fa-${isPicked ? 'solid fa-circle-check' : 'regular fa-circle'}`}></i>
                            </div>
                          </div>
                        );
                      })}
                  </div>

                  {/* Selected Tray */}
                  {customSelectedDishIds.length > 0 && (
                    <div className="fg-selected-tray">
                      <span style={{ fontSize: '12px', color: '#D8B4FE', fontWeight: 700, marginRight: '4px' }}>
                        {t('Selected')} ({customSelectedDishIds.length}):
                      </span>
                      {customSelectedDishIds.map((id) => {
                        const dish = dishesSource.find((d) => d.id === id);
                        if (!dish) return null;
                        return (
                          <span key={id} className="fg-tray-pill">
                            <span>{t(dish.name)}</span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleToggleCustomDish(id);
                              }}
                              title={t('Remove {name}', { name: t(dish.name) })}
                            >
                              ×
                            </button>
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* STEP 2: SET PREFERENCES */}
          {step === 2 && (
            <div>
              <p className="fg-step-intro-text">
                {t('Fine-tune your trail parameters for timing, budget, and travel style across {name}.', { name: t(currentDestination?.name || 'Goa') })}
              </p>

              <div className="fg-pref-grid">
                {/* Dietary Filter */}
                <div className="fg-pref-field">
                  <label>{t('Dietary Requirement')}</label>
                  <div className="fg-pref-btn-group">
                    {[
                      { id: 'all', label: 'Any Diet / All Flavors' },
                      { id: 'Veg', label: 'Vegetarian Only' },
                      { id: 'Non-Veg', label: 'Non-Veg & Seafood' }
                    ].map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        className={`fg-pref-choice-btn ${preferences.diet === item.id ? 'active' : ''}`}
                        onClick={() => setPreferences({ ...preferences, diet: item.id })}
                      >
                        {t(item.label)}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Number of Stops */}
                <div className="fg-pref-field">
                  <label>{t('Desired Number of Stops:')} {preferences.stopCount}</label>
                  <div className="fg-pref-btn-group">
                    {[2, 3, 4, 5, 6].map((num) => (
                      <button
                        key={num}
                        type="button"
                        className={`fg-pref-choice-btn ${preferences.stopCount === num ? 'active' : ''}`}
                        onClick={() => setPreferences({ ...preferences, stopCount: num })}
                      >
                        {t('{count} Stops', { count: num })}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Meal Period */}
                <div className="fg-pref-field">
                  <label>{t('Starting Meal Window')}</label>
                  <div className="fg-pref-btn-group">
                    {[
                      { id: 'Morning', label: 'Morning / Breakfast' },
                      { id: 'Lunch', label: 'Lunch / Midday' },
                      { id: 'Lunch & Dinner', label: 'Full Day (Lunch + Dinner)' },
                      { id: 'Late Night', label: 'Sunset & Late Night' }
                    ].map((period) => (
                      <button
                        key={period.id}
                        type="button"
                        className={`fg-pref-choice-btn ${preferences.mealPeriod === period.id ? 'active' : ''}`}
                        onClick={() => setPreferences({ ...preferences, mealPeriod: period.id })}
                      >
                        {t(period.label)}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Transport Mode */}
                <div className="fg-pref-field">
                  <label>{t('Transport Mode')}</label>
                  <div className="fg-pref-btn-group">
                    {[
                      { id: 'walking', label: '🚶 Walking / Old Town' },
                      { id: 'driving', label: '🚗 Cab / Scooter Drive' }
                    ].map((mode) => (
                      <button
                        key={mode.id}
                        type="button"
                        className={`fg-pref-choice-btn ${preferences.transport === mode.id ? 'active' : ''}`}
                        onClick={() => setPreferences({ ...preferences, transport: mode.id })}
                      >
                        {t(mode.label)}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Maximum Budget */}
                <div className="fg-pref-field" style={{ gridColumn: '1 / -1' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                    <label style={{ margin: 0 }}>{t('Budget Cap per Person')}</label>
                    <span style={{ color: '#34D399', fontWeight: 800 }}>
                      {t('Up to')} ₹{preferences.maxBudget}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="400"
                    max="4000"
                    step="100"
                    value={preferences.maxBudget}
                    onChange={(e) => setPreferences({ ...preferences, maxBudget: Number(e.target.value) })}
                    className="fg-pref-range-slider"
                  />
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--fg-text-muted)', marginTop: '4px' }}>
                    <span>₹400 ({t('Street food')})</span>
                    <span>₹2,000 ({t('Casual & Bistro')})</span>
                    <span>₹4,000+ ({t('Fine Dine')})</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: YOUR TRAIL (ITINERARY + SUMMARY) */}
          {step === 3 && (
            <div className="fg-trail-results-layout">
              {/* Left Column: Reorderable Ordered Stops */}
              <div>
                <div className="fg-itinerary-header">
                  <h3>
                    {t('Ordered Itinerary')} ({t('{count} Stops', { count: stops.length })})
                  </h3>
                  <small style={{ color: 'var(--fg-text-muted)' }}>
                    {t('Use arrows to reorder stops')}
                  </small>
                </div>

                <div className="fg-itinerary-list">
                  {stops.map((stop, index) => (
                    <div key={index} className="fg-itinerary-stop-card">
                      <div className="fg-stop-badge">
                        {stop.stopNumber}
                      </div>

                      <div className="fg-stop-img-box">
                        <img
                          src={stop.dishImage || FALLBACK_FOOD_IMG}
                          alt={t(stop.dishName)}
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = FALLBACK_FOOD_IMG;
                          }}
                        />
                      </div>

                      <div className="fg-stop-info">
                        <h4>{t(stop.restaurantName)}</h4>
                        <div className="fg-stop-dish">
                          ✨ {t('Must Order:')} {t(stop.dishName)}
                        </div>
                        <p className="fg-stop-address">
                          📍 {t(stop.neighborhood || stop.address)} • {t('Suggested:')} {t(stop.suggestedTime)}
                        </p>
                        <div className="fg-stop-leg-meta">
                          <span style={{ color: '#34D399', fontWeight: 700 }}>
                            {t(stop.priceEstimate)}
                          </span>
                          <span>•</span>
                          <span>{t(stop.distanceToNext)}</span>
                        </div>
                      </div>

                      {/* Reorder & Delete controls */}
                      <div className="fg-stop-controls">
                        <button
                          type="button"
                          className="fg-stop-btn-order"
                          disabled={index === 0}
                          onClick={() => handleMoveStop(index, -1)}
                          title={t('Move earlier')}
                        >
                          ▲
                        </button>
                        <button
                          type="button"
                          className="fg-stop-btn-order"
                          disabled={index === stops.length - 1}
                          onClick={() => handleMoveStop(index, 1)}
                          title={t('Move later')}
                        >
                          ▼
                        </button>
                        <button
                          type="button"
                          className="fg-stop-btn-delete"
                          onClick={() => handleDeleteStop(index)}
                          title={t('Remove stop')}
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right Column: Trail Summary Card */}
              <div className="fg-trail-summary-card">
                <div className="fg-summary-badge">
                  <span>✦</span>
                  <span>{t('TRAVIO CURATED ROUTE')}</span>
                </div>

                <h3>{t('{name} Food Trail', { name: t(currentDestination?.name || 'Goa') })}</h3>

                <div className="fg-summary-stats-grid">
                  <div className="fg-summary-stat-box">
                    <span className="lbl">{t('Total Stops')}</span>
                    <span className="val purple">{t('{count} Stops', { count: stops.length })}</span>
                  </div>

                  <div className="fg-summary-stat-box">
                    <span className="lbl">{t('Est. Budget / Person')}</span>
                    <span className="val green">₹{summaryBudget}</span>
                  </div>

                  <div className="fg-summary-stat-box">
                    <span className="lbl">{t('Approx Distance')}</span>
                    <span className="val">{summaryDistance} km</span>
                  </div>

                  <div className="fg-summary-stat-box">
                    <span className="lbl">{t('Est. Duration')}</span>
                    <span className="val">{t(summaryDuration)}</span>
                  </div>
                </div>

                {/* Primary Action: OPEN IN MAP */}
                <button
                  type="button"
                  className="btn-open-in-map"
                  onClick={() => onOpenInMap(stops, currentDestination)}
                  title={t("View this entire food trail plotted on Travio's interactive map")}
                >
                  <i className="fa-solid fa-map-location-dot" style={{ fontSize: '18px' }}></i>
                  <span>{t('Open in Map')}</span>
                </button>

                {/* Secondary Action: SAVE TRAIL */}
                <button
                  type="button"
                  className={`btn-save-trail-action ${isSavedSuccess ? 'saved' : ''}`}
                  onClick={() => {
                    const trailObj = {
                      id: `trail-${Date.now()}`,
                      destinationId: currentDestination?.id || 'goa',
                      destinationName: currentDestination?.name || 'Goa',
                      name: `${currentDestination?.name || 'Goa'} Food Trail (${stops.length} Stops)`,
                      date: formatDate(new Date().toISOString().slice(0, 10)),
                      stops,
                      summaryBudget,
                      totalBudget: summaryBudget,
                      summaryDistance
                    };
                    onSaveTrail(trailObj);
                    setIsSavedSuccess(true);
                  }}
                  title={t('Save this itinerary to your profile')}
                >
                  <i className={`fa-${isSavedSuccess ? 'solid fa-check' : 'solid fa-bookmark'}`}></i>
                  <span>{isSavedSuccess ? t('Saved to Food Journeys!') : t('Save Food Journey')}</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Wizard Footer Controls */}
        <div className="fg-wizard-footer">
          {step > 1 ? (
            <button
              type="button"
              className="fg-btn-wizard-back"
              onClick={() => setStep((s) => s - 1)}
            >
              ← {t('Back')}
            </button>
          ) : (
            <button
              type="button"
              className="fg-btn-wizard-back"
              onClick={onClose}
            >
              {t('Cancel')}
            </button>
          )}

          {step === 1 && (
            <button
              type="button"
              className="fg-btn-wizard-next"
              onClick={handleProceedToStep2}
            >
              <span>{t('Next: Set Preferences')}</span>
              <i className="fa-solid fa-arrow-right"></i>
            </button>
          )}

          {step === 2 && (
            <button
              type="button"
              className="fg-btn-wizard-next"
              onClick={handleBuildTrailItinerary}
            >
              <span>{t('Generate My Trail')}</span>
              <i className="fa-solid fa-sparkles"></i>
            </button>
          )}

          {step === 3 && (
            <button
              type="button"
              className="fg-btn-wizard-next"
              onClick={() => onOpenInMap(stops, currentDestination)}
            >
              <span>{t('Launch in Map →')}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
