import { useLanguage } from '../../context/LanguageContext';
import { FALLBACK_FOOD_IMG } from '../../data/foodGuideData';
import { getOptimizedCardImage } from '../../utils/imageUtils';

export default function FoodCard({
  dish,
  isFavourited,
  onToggleFavourite,
  onViewDetails,
  onAddToTrail,
  isInTrail
}) {
  const { t } = useLanguage();
  const isVeg = String(dish.diet || '').trim().toLowerCase() === 'veg';

  const handleImgError = (e) => {
    e.currentTarget.onerror = null;
    e.currentTarget.src = FALLBACK_FOOD_IMG;
  };

  return (
    <article className="fg-dish-card">
      <div className="fg-card-image-box">
        <img
          src={getOptimizedCardImage(dish.image || FALLBACK_FOOD_IMG, 520)}
          alt={dish.name}
          className="fg-card-img"
          decoding="async"
          onError={handleImgError}
        />

        {/* Top Badges */}
        <div className="fg-card-badges-top">
          <span className={`fg-badge-diet ${isVeg ? 'veg' : 'non-veg'}`}>
            <span>●</span>
            <span>{isVeg ? t('phrases.Veg', 'Veg') : t('phrases.Non-Veg', 'Non-Veg')}</span>
          </span>

          <span className="fg-badge-rating">
            <i className="fa-solid fa-star"></i>
            <span>{dish.rating}</span>
          </span>
        </div>

        {/* Top Action: Favourite Button */}
        <div className="fg-card-actions-top">
          <button
            type="button"
            className={`fg-btn-fav ${isFavourited ? 'favourited' : ''}`}
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavourite(dish);
            }}
            title={isFavourited ? t('phrases.Remove from favourites', 'Remove from favourites') : t('phrases.Save to favourites', 'Save to favourites')}
            aria-label={t('Favourite {name}', { name: t(dish.name) })}
          >
            <i className={`fa-${isFavourited ? 'solid' : 'regular'} fa-heart`}></i>
          </button>
        </div>

        {/* Bottom Destination Tag */}
        <div className="fg-card-location-tag">
          📍 {t(dish.destinationName)}
        </div>
      </div>

      <div className="fg-card-body">
        <div className="fg-card-cuisine-meta">
          <span className="fg-card-cuisine">{t(dish.cuisine)}</span>
          <span className="fg-card-est-type">{t(dish.establishment)}</span>
        </div>

        <h3 className="fg-card-title" title={t(dish.name)}>
          {t(dish.name)}
        </h3>

        <p className="fg-card-desc">
          {t(dish.description)}
        </p>

        <div className="fg-card-price-taste">
          <span className="fg-price-tag">
            ₹{dish.minPrice}–₹{dish.maxPrice}
          </span>
          <span className="fg-taste-tag" title={t(dish.tasteProfile)}>
            {t(dish.tasteProfile)}
          </span>
        </div>

        <div className="fg-card-footer-btns">
          <button
            type="button"
            className="fg-btn-view-details"
            onClick={() => onViewDetails(dish)}
          >
            <span>{t('phrases.Details', 'Details')}</span>
            <i className="fa-solid fa-arrow-right" style={{ marginLeft: '4px', fontSize: '11px' }}></i>
          </button>

          <button
            type="button"
            className={`fg-btn-add-trail ${isInTrail ? 'added' : ''}`}
            onClick={(e) => {
              e.stopPropagation();
              onAddToTrail(dish);
            }}
            title={isInTrail ? t('phrases.Included in your Food Trail', 'Included in your Food Trail') : t('phrases.Add to Food Trail itinerary', 'Add to Food Trail itinerary')}
          >
            <i className={`fa-solid ${isInTrail ? 'fa-check' : 'fa-plus'}`}></i>
            <span>{isInTrail ? t('phrases.In Trail', 'In Trail') : t('phrases.Add Trail', 'Add Trail')}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
