import { useRef, useState } from 'react';
import { Bath, CalendarClock, Send } from 'lucide-react';
import { BookingDialog } from './components/BookingDialog';
import { Gallery } from './components/Gallery';
import { Photo } from './components/Photo';
import { brand, howTo, owner, services, type ServiceId } from './data/site';
import { formatMoney } from './lib/format';
import { loadBookings, type SavedBooking } from './lib/storage';

const howIcons = [Bath, CalendarClock, Send];

export default function App() {
  const openerRef = useRef<HTMLElement | null>(null);
  const [bookings, setBookings] = useState<SavedBooking[]>(() => loadBookings());
  const [session, setSession] = useState<{ id: number; service: ServiceId | null } | null>(null);

  function openBooking(service: ServiceId | null, opener: HTMLElement) {
    openerRef.current = opener;
    setBookings(loadBookings());
    setSession({ id: Date.now(), service });
  }

  function closeBooking() {
    const opener = openerRef.current;
    setSession(null);
    window.setTimeout(() => opener?.focus(), 40);
  }

  return (
    <>
      <div id="top">
        <header className="site-header">
          <div className="header-inner">
            <a className="brand" href="#top">
              {brand.name}
            </a>
            <nav aria-label="Розділи">
              <a href="#chan">Чан</a>
              <a href="#sauna">Сауна</a>
              <a href="#gallery">Галерея</a>
            </nav>
            <button type="button" className="btn btn-pine header-cta" onClick={(event) => openBooking(null, event.currentTarget)}>
              Обрати час
            </button>
          </div>
        </header>

        <section className="hero">
          <div className="hero-copy">
            <p className="kicker">Приватний відпочинок</p>
            <h1>{brand.title}</h1>
            <p className="lead">{brand.lead}</p>
          </div>
          <div className="hero-panels">
            {(['chan', 'sauna'] as const).map((id) => {
              const item = services[id];
              return (
                <article className="panel frame" key={id}>
                  <Photo
                    src={item.heroImage}
                    alt={item.heroAlt}
                    eager
                    position={item.heroPosition}
                    fallback={item.fallback}
                  />
                  <div className="panel-shade" />
                  <div className="panel-copy">
                    <h2>{item.name}</h2>
                    <p>
                      {formatMoney(item.pricePerHour)}/год · до {item.capacity} гостей
                    </p>
                    <button type="button" className="btn btn-milk" onClick={(event) => openBooking(id, event.currentTarget)}>
                      {item.cta}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {(['chan', 'sauna'] as const).map((id) => {
          const item = services[id];
          return (
            <section className={id === 'sauna' ? 'service service-flip' : 'service'} id={id} key={id}>
              <div className="frame service-photo">
                <Photo src={item.image} alt={item.alt} position={item.imagePosition} fallback={item.fallback} />
              </div>
              <div className="service-copy">
                <p className="kicker">{item.kicker}</p>
                <h2>{item.name}</h2>
                <p>{item.description}</p>
                <ul className="facts">
                  <li>
                    <span>Місткість</span>
                    <strong>до {item.capacity} гостей</strong>
                  </li>
                  <li>
                    <span>Ставка</span>
                    <strong>{formatMoney(item.pricePerHour)}/год</strong>
                  </li>
                  <li>
                    <span>Мінімум</span>
                    <strong>{item.minHours} години</strong>
                  </li>
                </ul>
                <button type="button" className="btn btn-pine" onClick={(event) => openBooking(id, event.currentTarget)}>
                  {item.cta}
                </button>
              </div>
            </section>
          );
        })}

        <Gallery />

        <section className="howto" id="howto">
          <div className="section-intro">
            <p className="kicker">Три кроки</p>
            <h2>Як забронювати</h2>
          </div>
          <ol>
            {howTo.map((step, index) => {
              const Icon = howIcons[index];
              return (
                <li key={step.title}>
                  <Icon size={22} strokeWidth={1.5} aria-hidden="true" />
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </li>
              );
            })}
          </ol>
        </section>

        {owner.reviews.length > 0 && (
          <section className="reviews">
            <div className="section-intro">
              <p className="kicker">Відгуки</p>
              <h2>Гості</h2>
            </div>
            <ul>
              {owner.reviews.map((review) => (
                <li key={review.name}>
                  <blockquote>{review.text}</blockquote>
                  <cite>{review.name}</cite>
                </li>
              ))}
            </ul>
          </section>
        )}

        <footer className="site-footer">
          <div className="footer-inner">
            <p className="brand">{brand.name}</p>
            <p>{owner.address ?? 'Демонстраційна локація в Карпатах. Точну адресу власник додає в конфігурації.'}</p>
            {owner.phone && (
              <p>
                <a href={`tel:${owner.phone.replace(/\s/g, '')}`}>{owner.phone}</a>
              </p>
            )}
            {owner.messengerUrl && (
              <p>
                <a href={owner.messengerUrl}>{owner.messengerLabel}</a>
              </p>
            )}
            <p className="fine">Локація, тарифи й доступність на цьому сайті демонстраційні. Онлайн-оплати немає.</p>
          </div>
        </footer>
      </div>

      {session && (
        <BookingDialog
          key={session.id}
          initialService={session.service}
          bookings={bookings}
          onClose={closeBooking}
          onBooked={() => setBookings(loadBookings())}
        />
      )}
    </>
  );
}
