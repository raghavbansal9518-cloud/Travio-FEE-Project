import { useRef, useState, useEffect } from 'react';
import DestinationCard from './DestinationCard';

export default function DestinationCarousel({
  destinations,
  badgeIcon,
  badgeIconStyle,
  badgeText,
  title,
  subtitle,
  sectionClassName = 'trending-section',
  prevLabel = 'Previous destinations',
  nextLabel = 'Next destinations',
  useAiMatchTag = false
}) {
  const carouselRef = useRef(null);
  const [isHovered, setIsHovered] = useState(false);

  const scroll = (direction) => {
    if (!carouselRef.current) return;
    const scrollAmount = direction === 'left' ? -360 : 360;
    carouselRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
  };

  // Auto-advance carousel every 3.5 seconds while pointer is outside the section
  useEffect(() => {
    if (isHovered || !Array.isArray(destinations) || destinations.length === 0) return undefined;

    const timer = setInterval(() => {
      const container = carouselRef.current;
      if (!container) return;
      const { scrollLeft, scrollWidth, clientWidth } = container;
      if (scrollLeft + clientWidth >= scrollWidth - 20) {
        container.scrollTo({ left: 0, behavior: 'smooth' });
      } else {
        container.scrollBy({ left: 360, behavior: 'smooth' });
      }
    }, 3500);

    return () => clearInterval(timer);
  }, [isHovered, destinations]);

  return (
    <section
      className={sectionClassName}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="trending-carousel-header">
        <div className="section-header" style={{ marginBottom: 0 }}>
          <div className="section-tag">
            <i className={`fa-solid ${badgeIcon}`} style={badgeIconStyle}></i> {badgeText}
          </div>
          <h2 className="section-title">{title}</h2>
          <p className="section-subtitle">{subtitle}</p>
        </div>

        <div className="carousel-nav-arrows">
          <button
            type="button"
            className="carousel-arrow-btn"
            onClick={() => scroll('left')}
            aria-label={prevLabel}
            title="Scroll Left"
          >
            <i className="fa-solid fa-chevron-left"></i>
          </button>
          <button
            type="button"
            className="carousel-arrow-btn"
            onClick={() => scroll('right')}
            aria-label={nextLabel}
            title="Scroll Right"
          >
            <i className="fa-solid fa-chevron-right"></i>
          </button>
        </div>
      </div>

      <div className="trending-cards-carousel" ref={carouselRef}>
        {destinations.map((dest) => (
          <DestinationCard
            key={dest.id}
            destination={dest}
            aiTag={useAiMatchTag ? dest.aiMatchTag || '98% Match' : undefined}
          />
        ))}
      </div>
    </section>
  );
}
