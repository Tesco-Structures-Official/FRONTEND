import { useState, useEffect, useCallback, useRef } from 'react';
import { ChevronLeft, ChevronRight, X, Expand } from 'lucide-react';
import Seo from '../components/Seo';
import './Gallery.css';

const SITE = 'https://www.tescostructures.com';
const PAGE_URL = `${SITE}/gallery/`;
const TITLE = 'Project Gallery | Tensile & Steel Structures | Tesco Structures';
const DESCRIPTION =
  'See completed Tesco Structures projects: tensile stadium roofs, car parking sheds, car porch and entrance canopies, conical umbrellas and rooftop tensile roofs.';

// Real project photos. width/height are the intrinsic size of the full image so
// the browser reserves the right space and nothing is ever stretched.
const PHOTOS = [
  {
    file: 'tensile-stadium-grandstand-roof',
    title: 'Stadium Grandstand Tensile Roof',
    category: 'Tensile Structure',
    alt: 'Tensile membrane roof over a stadium grandstand built by Tesco Structures',
    width: 1920,
    height: 1080,
  },
  {
    file: 'tensile-car-porch-canopy',
    title: 'Residential Car Porch Canopy',
    category: 'Car Porch',
    alt: 'Cantilever tensile car porch canopy at a residence',
    width: 1920,
    height: 856,
  },
  {
    file: 'conical-tensile-umbrella-park',
    title: 'Conical Tensile Umbrellas',
    category: 'Landscape Shade',
    alt: 'Conical tensile umbrella shade structures in a park',
    width: 1920,
    height: 1080,
  },
  {
    file: 'villa-tensile-entrance-canopy',
    title: 'Villa Entrance Canopy',
    category: 'Entrance Canopy',
    alt: 'Tensile entrance canopy at a villa',
    width: 1920,
    height: 1080,
  },
  {
    file: 'rooftop-arched-tensile-roof',
    title: 'Rooftop Arched Tensile Roof',
    category: 'Rooftop Structure',
    alt: 'Arched steel truss rooftop with tensile membrane roofing',
    width: 1920,
    height: 1080,
  },
  {
    file: 'tensile-car-parking-shed',
    title: 'Tensile Car Parking Shed',
    category: 'Car Parking',
    alt: 'Tensile car parking shed covering parked cars',
    width: 1920,
    height: 1080,
  },
];

const full = (p) => `/images/gallery/${p.file}.webp`;
const thumb = (p) => `/images/gallery/${p.file}-thumb.webp`;

export const gallerySchemas = [
  {
    '@context': 'https://schema.org',
    '@type': 'ImageGallery',
    name: 'Tesco Structures Project Gallery',
    description: DESCRIPTION,
    url: PAGE_URL,
    publisher: { '@type': 'Organization', name: 'Tesco Structures', url: `${SITE}/` },
    image: PHOTOS.map((p) => ({
      '@type': 'ImageObject',
      contentUrl: `${SITE}${full(p)}`,
      name: p.title,
      description: p.alt,
      width: p.width,
      height: p.height,
    })),
  },
  {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
      { '@type': 'ListItem', position: 2, name: 'Gallery', item: PAGE_URL },
    ],
  },
];

const Gallery = () => {
  const [active, setActive] = useState(null); // index of the open photo, or null
  const closeBtnRef = useRef(null);
  const lastTriggerRef = useRef(null);
  const touchX = useRef(null);

  const open = (i, e) => {
    lastTriggerRef.current = e?.currentTarget || null;
    setActive(i);
  };
  const close = useCallback(() => setActive(null), []);
  const next = useCallback(() => setActive((i) => (i + 1) % PHOTOS.length), []);
  const prev = useCallback(() => setActive((i) => (i - 1 + PHOTOS.length) % PHOTOS.length), []);

  const isOpen = active !== null;

  // Keyboard controls, scroll lock and focus handling while the lightbox is open.
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowRight') next();
      else if (e.key === 'ArrowLeft') prev();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    closeBtnRef.current?.focus();
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      lastTriggerRef.current?.focus?.();
    };
  }, [isOpen, close, next, prev]);

  // Preload the neighbours so prev/next feel instant.
  useEffect(() => {
    if (!isOpen) return;
    [active + 1, active - 1].forEach((i) => {
      const p = PHOTOS[(i + PHOTOS.length) % PHOTOS.length];
      const img = new Image();
      img.src = full(p);
    });
  }, [active, isOpen]);

  const onTouchStart = (e) => {
    touchX.current = e.touches[0].clientX;
  };
  const onTouchEnd = (e) => {
    if (touchX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchX.current;
    if (Math.abs(dx) > 50) (dx < 0 ? next : prev)();
    touchX.current = null;
  };

  const current = isOpen ? PHOTOS[active] : null;

  return (
    <div className="gallery-page-container">
      <Seo
        schemas={gallerySchemas}
        title={TITLE}
        description={DESCRIPTION}
        canonical={PAGE_URL}
        ogTitle={TITLE}
        ogUrl={PAGE_URL}
        ogImage={`${SITE}${full(PHOTOS[0])}`}
        ogDescription={DESCRIPTION}
        twitterCard="summary_large_image"
        twitterTitle={TITLE}
        twitterDescription={DESCRIPTION}
        twitterImage={`${SITE}${full(PHOTOS[0])}`}
        twitterImageAlt={PHOTOS[0].alt}
      />

      <header className="gallery-hero">
        <span className="gallery-badge">Our Gallery</span>
        <h1 className="gallery-title">
          Projects That <span className="gallery-title-accent">Stand Tall</span>
        </h1>
        <p className="gallery-subtitle">
          A look at tensile and steel structures we have designed, fabricated and installed,
          from stadium roofs to car parking sheds and entrance canopies.
        </p>
      </header>

      <section className="gallery-grid" aria-label="Project photos">
        {PHOTOS.map((p, i) => (
          <figure className="gallery-item" key={p.file}>
            <button
              type="button"
              className="gallery-item-btn"
              onClick={(e) => open(i, e)}
              aria-label={`View larger: ${p.title}`}
            >
              <img
                src={thumb(p)}
                alt={p.alt}
                width={p.width}
                height={p.height}
                loading={i < 3 ? 'eager' : 'lazy'}
                decoding="async"
              />
              <span className="gallery-item-overlay" aria-hidden="true">
                <span className="gallery-item-text">
                  <span className="gallery-item-category">{p.category}</span>
                  <span className="gallery-item-title">{p.title}</span>
                </span>
                <span className="gallery-item-icon">
                  <Expand size={18} strokeWidth={2} />
                </span>
              </span>
            </button>
          </figure>
        ))}
      </section>

      {current && (
        <div
          className="gallery-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={current.title}
          onClick={close}
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
        >
          <button
            ref={closeBtnRef}
            type="button"
            className="gallery-lb-btn gallery-lb-close"
            onClick={close}
            aria-label="Close"
          >
            <X size={22} />
          </button>
          <button
            type="button"
            className="gallery-lb-btn gallery-lb-prev"
            onClick={(e) => {
              e.stopPropagation();
              prev();
            }}
            aria-label="Previous photo"
          >
            <ChevronLeft size={26} />
          </button>

          <figure className="gallery-lb-figure" onClick={(e) => e.stopPropagation()}>
            <img
              key={current.file}
              className="gallery-lb-img"
              src={full(current)}
              alt={current.alt}
              width={current.width}
              height={current.height}
            />
            <figcaption className="gallery-lb-caption">
              <span className="gallery-lb-title">{current.title}</span>
              <span className="gallery-lb-count">
                {active + 1} / {PHOTOS.length}
              </span>
            </figcaption>
          </figure>

          <button
            type="button"
            className="gallery-lb-btn gallery-lb-next"
            onClick={(e) => {
              e.stopPropagation();
              next();
            }}
            aria-label="Next photo"
          >
            <ChevronRight size={26} />
          </button>
        </div>
      )}
    </div>
  );
};

export default Gallery;
