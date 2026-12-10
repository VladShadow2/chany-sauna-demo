import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { gallery } from '../data/site';
import { Photo } from './Photo';

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function Gallery() {
  const [index, setIndex] = useState<number | null>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const isOpen = index !== null;

  useEffect(() => {
    if (!isOpen) return;
    const top = document.getElementById('top');
    top?.setAttribute('aria-hidden', 'true');
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialogRef.current?.focus();
    const opener = openerRef.current;

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setIndex(null);
        return;
      }
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        setIndex((current) => (current === null ? current : (current + 1) % gallery.length));
      }
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        setIndex((current) => (current === null ? current : (current - 1 + gallery.length) % gallery.length));
      }
      if (event.key !== 'Tab' || !dialogRef.current) return;
      const nodes = [...dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)];
      if (!nodes.length) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || !dialogRef.current.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      top?.removeAttribute('aria-hidden');
      document.body.style.overflow = previousOverflow;
      window.setTimeout(() => opener?.focus(), 0);
    };
  }, [isOpen]);

  const photo = index === null ? null : gallery[index];

  return (
    <section className="gallery-section" id="gallery">
      <div className="section-intro">
        <p className="kicker">Атмосфера</p>
        <h2>Галерея</h2>
        <p>Світлини зібрані для демонстрації. Це ілюстрації, не фотографії конкретного об’єкта.</p>
      </div>
      <div className="gallery-grid">
        {gallery.map((item, itemIndex) => (
          <figure key={item.src} className={itemIndex === 0 ? 'shot shot-lead' : 'shot'}>
            <button
              type="button"
              className="frame shot-button"
              onClick={(event) => {
                openerRef.current = event.currentTarget;
                setIndex(itemIndex);
              }}
            >
              <Photo src={item.src} alt={item.alt} position={item.position} fallback={item.fallback} />
              <span className="shot-open">Відкрити фото</span>
            </button>
            <figcaption>
              {item.caption}
              <span>Ілюстрація для демо</span>
            </figcaption>
          </figure>
        ))}
      </div>

      {photo &&
        createPortal(
          <div className="overlay lightbox-overlay" onMouseDown={(event) => {
            if (event.target === event.currentTarget) setIndex(null);
          }}>
            <div
              className="lightbox"
              role="dialog"
              aria-modal="true"
              aria-label={photo.caption}
              tabIndex={-1}
              ref={dialogRef}
            >
              <p className="lightbox-caption">
                {photo.caption}
                <span>Ілюстрація для демо</span>
              </p>
              <img src={photo.src} alt={photo.alt} />
              <div className="lightbox-tools">
                <button type="button" className="icon-btn" aria-label="Попереднє фото" onClick={() => setIndex((index! - 1 + gallery.length) % gallery.length)}>
                  <ChevronLeft size={20} />
                </button>
                <button type="button" className="icon-btn" aria-label="Наступне фото" onClick={() => setIndex((index! + 1) % gallery.length)}>
                  <ChevronRight size={20} />
                </button>
                <button type="button" className="icon-btn" aria-label="Закрити перегляд" onClick={() => setIndex(null)}>
                  <X size={20} />
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </section>
  );
}
