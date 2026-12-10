import { useEffect, useId, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { Minus, Plus, X } from 'lucide-react';
import { schedule, services, type ServiceId } from '../data/site';
import { isSlotFree, slotState, startHours } from '../lib/availability';
import { formatMoney, guestsLabel, hoursLabel } from '../lib/format';
import {
  addDaysIso,
  daysInMonth,
  formatHour,
  formatInterval,
  formatMonthTitle,
  formatUkDate,
  getKyivNow,
  pad,
  shiftMonth,
  weekdayMonIndex,
} from '../lib/kyiv';
import { isValidName, parseUaPhone } from '../lib/phone';
import { persistBooking, type SavedBooking } from '../lib/storage';

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'];

type Step = 1 | 2 | 3;

type Draft = {
  serviceId: ServiceId | null;
  date: string;
  duration: number;
  guests: number;
  startHour: number | null;
  name: string;
  phone: string;
  comment: string;
};

type BookingDialogProps = {
  initialService: ServiceId | null;
  bookings: readonly SavedBooking[];
  onClose: () => void;
  onBooked: (entry: SavedBooking) => void;
};

function serviceList(): ServiceId[] {
  return ['chan', 'sauna'];
}

export function BookingDialog({ initialService, bookings, onClose, onBooked }: BookingDialogProps) {
  const now = getKyivNow();
  const maxDate = addDaysIso(now.isoDate, schedule.horizonDays);
  const titleId = useId();
  const hintId = useId();
  const nameErrorId = useId();
  const phoneErrorId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const submitted = useRef(false);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const [step, setStep] = useState<Step>(1);
  const [cursor, setCursor] = useState({ year: now.year, month: now.month });
  const [draft, setDraft] = useState<Draft>({
    serviceId: initialService,
    date: now.isoDate,
    duration: schedule.durations[0],
    guests: 2,
    startHour: null,
    name: '',
    phone: '',
    comment: '',
  });
  const [timeNotice, setTimeNotice] = useState('');
  const [guestNotice, setGuestNotice] = useState('');
  const [stepError, setStepError] = useState('');
  const [nameError, setNameError] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [result, setResult] = useState<SavedBooking | null>(null);
  const [keyboardInset, setKeyboardInset] = useState(0);

  const service = draft.serviceId ? services[draft.serviceId] : null;
  const total = service ? service.pricePerHour * draft.duration : null;
  const capacity = service?.capacity ?? services.chan.capacity;

  useEffect(() => {
    const top = document.getElementById('top');
    const previousOverflow = document.body.style.overflow;
    top?.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = 'hidden';
    dialogRef.current?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== 'Tab' || !dialogRef.current) return;
      const nodes = [...dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
        (node) => node.tabIndex !== -1,
      );
      if (!nodes.length) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || !dialogRef.current.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !dialogRef.current.contains(active))) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      top?.removeAttribute('aria-hidden');
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    if (step === 3) headingRef.current?.focus();
  }, [step]);

  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const sync = () => {
      const inset = Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop);
      setKeyboardInset(inset);
      document.documentElement.style.setProperty('--vv-height', `${viewport.height}px`);
      document.documentElement.style.setProperty('--keyboard-inset', `${inset}px`);
    };
    sync();
    viewport.addEventListener('resize', sync);
    viewport.addEventListener('scroll', sync);
    return () => {
      viewport.removeEventListener('resize', sync);
      viewport.removeEventListener('scroll', sync);
      document.documentElement.style.removeProperty('--vv-height');
      document.documentElement.style.removeProperty('--keyboard-inset');
    };
  }, []);

  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    const apply = () => document.documentElement.style.setProperty('--bar-h', `${bar.offsetHeight}px`);
    apply();
    const observer = new ResizeObserver(apply);
    observer.observe(bar);
    return () => observer.disconnect();
  }, [step, keyboardInset, draft.serviceId, draft.startHour]);

  useEffect(() => {
    const root = dialogRef.current;
    if (!root) return;
    const onFocus = (event: FocusEvent) => {
      const target = event.target;
      if (!(target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement)) return;
      window.setTimeout(() => {
        target.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      }, 60);
    };
    root.addEventListener('focusin', onFocus);
    return () => root.removeEventListener('focusin', onFocus);
  }, []);

  function lostSlot(serviceId: ServiceId | null, date: string, duration: number, startHour: number | null) {
    if (serviceId == null || startHour == null) return false;
    return !isSlotFree(serviceId, date, duration, startHour, now, bookings);
  }

  function selectService(serviceId: ServiceId) {
    const nextCapacity = services[serviceId].capacity;
    const lost = lostSlot(serviceId, draft.date, draft.duration, draft.startHour);
    setGuestNotice(draft.guests > nextCapacity ? `Для цієї послуги максимум ${nextCapacity} гостей.` : '');
    setTimeNotice(lost ? 'Обраний час недоступний для цієї послуги. Оберіть іншу годину.' : '');
    setStepError('');
    setDraft((current) => ({
      ...current,
      serviceId,
      guests: Math.min(current.guests, nextCapacity),
      startHour: lost ? null : current.startHour,
    }));
  }

  function changeDate(date: string) {
    const lost = lostSlot(draft.serviceId, date, draft.duration, draft.startHour);
    setTimeNotice(lost ? 'Обраний час більше не доступний на цю дату. Оберіть іншу годину.' : '');
    setStepError('');
    setDraft((current) => ({ ...current, date, startHour: lost ? null : current.startHour }));
  }

  function changeDuration(duration: number) {
    const lost = lostSlot(draft.serviceId, draft.date, duration, draft.startHour);
    setTimeNotice(lost ? 'Обраний час більше не доступний для нової тривалості. Оберіть іншу годину.' : '');
    setStepError('');
    setDraft((current) => ({ ...current, duration, startHour: lost ? null : current.startHour }));
  }

  function changeGuests(next: number) {
    const clamped = Math.min(capacity, Math.max(1, next));
    setGuestNotice('');
    setDraft((current) => ({ ...current, guests: clamped }));
  }

  function nextStep() {
    if (!draft.serviceId) {
      setStepError('Оберіть чан або сауну.');
      return;
    }
    if (draft.guests < 1 || draft.guests > services[draft.serviceId].capacity) {
      setStepError('Перевірте кількість гостей.');
      return;
    }
    if (draft.startHour == null) {
      setStepError('Оберіть вільну годину.');
      return;
    }
    if (!isSlotFree(draft.serviceId, draft.date, draft.duration, draft.startHour, now, bookings)) {
      setDraft((current) => ({ ...current, startHour: null }));
      setTimeNotice('Цей час уже недоступний. Оберіть іншу годину.');
      setStepError('Цей час уже недоступний. Оберіть іншу годину.');
      return;
    }
    setStepError('');
    setStep(2);
  }

  function submit() {
    if (submitted.current) return;
    const nameOk = isValidName(draft.name);
    const phone = parseUaPhone(draft.phone);
    setNameError(nameOk ? '' : 'Вкажіть ім’я.');
    setPhoneError(phone ? '' : 'Вкажіть український номер, наприклад +380 67 123 45 67.');
    if (!nameOk) {
      nameRef.current?.focus();
      return;
    }
    if (!phone) {
      phoneRef.current?.focus();
      return;
    }
    if (!draft.serviceId || draft.startHour == null) {
      setStep(1);
      setStepError('Оберіть послугу й вільну годину.');
      return;
    }
    if (!isSlotFree(draft.serviceId, draft.date, draft.duration, draft.startHour, now, bookings)) {
      setDraft((current) => ({ ...current, startHour: null }));
      setTimeNotice('Цей час уже зайнятий. Оберіть іншу годину.');
      setStep(1);
      return;
    }
    submitted.current = true;
    const entry: SavedBooking = {
      id: crypto.randomUUID(),
      serviceId: draft.serviceId,
      date: draft.date,
      startHour: draft.startHour,
      duration: draft.duration,
      guests: draft.guests,
      total: services[draft.serviceId].pricePerHour * draft.duration,
      createdAt: new Date().toISOString(),
    };
    persistBooking(entry);
    onBooked(entry);
    setResult(entry);
    setStep(3);
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (step === 1) nextStep();
    else if (step === 2) submit();
    else onClose();
  }

  const hours = draft.serviceId ? startHours(draft.duration) : [];
  const freeCount = draft.serviceId
    ? hours.filter((hour) => slotState(draft.serviceId!, draft.date, draft.duration, hour, now, bookings) === 'free').length
    : 0;
  const leadBlank = Array.from({ length: weekdayMonIndex(`${cursor.year}-${pad(cursor.month)}-01`) }, () => null);
  const monthDays = Array.from({ length: daysInMonth(cursor.year, cursor.month) }, (_, index) => {
    return `${cursor.year}-${pad(cursor.month)}-${pad(index + 1)}`;
  });
  const cells = [...leadBlank, ...monthDays];
  while (cells.length % 7 !== 0) cells.push(null);

  const previousMonth = shiftMonth(cursor.year, cursor.month, -1);
  const nextMonth = shiftMonth(cursor.year, cursor.month, 1);
  const previousLast = `${previousMonth.year}-${pad(previousMonth.month)}-${pad(daysInMonth(previousMonth.year, previousMonth.month))}`;
  const nextFirst = `${nextMonth.year}-${pad(nextMonth.month)}-01`;
  const actionLabel = step === 2 ? 'Залишити заявку' : step === 3 ? 'Закрити' : 'Далі';
  const heading = step === 3 ? 'Демо-заявку створено в цьому браузері' : step === 2 ? 'Контакти' : 'Послуга й час';
  const showMobileDetails = step === 2 && keyboardInset < 80;

  return createPortal(
    <div
      className="overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className={keyboardInset > 80 ? 'dialog keyboard-open' : 'dialog'}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={hintId}
        tabIndex={-1}
        ref={dialogRef}
      >
        <div className="dialog-head">
          <button type="button" className="icon-btn close-btn" aria-label="Закрити" onClick={onClose}>
            <X size={20} />
          </button>
          <p className="kicker">Бронювання</p>
          <h2 id={titleId} ref={headingRef} tabIndex={-1}>
            {heading}
          </h2>
          <p className="hint" id={hintId}>
            Тарифи, локація й зайняті години демонстраційні. Час рахується за Києвом.
          </p>
          <div className="steps" aria-label="Кроки бронювання">
            {([1, 2, 3] as const).map((item) => {
              const label = item === 1 ? 'Послуга й час' : item === 2 ? 'Контакти' : 'Готово';
              const current = step === item;
              if (step === 3 || item === 3) {
                return (
                  <span key={item} className={current ? 'step is-current' : 'step'} aria-current={current ? 'step' : undefined}>
                    {item}. {label}
                  </span>
                );
              }
              return (
                <button
                  key={item}
                  type="button"
                  className={current ? 'step is-current' : 'step'}
                  aria-current={current ? 'step' : undefined}
                  onClick={() => {
                    if (item === 1) setStep(1);
                    if (item === 2) {
                      if (step === 1) nextStep();
                      else setStep(2);
                    }
                  }}
                >
                  {item}. {label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="dialog-grid">
          <div className="dialog-main">
            <form id="booking-form" onSubmit={onSubmit}>
              {step === 1 && (
                <div className="step-body">
                  <fieldset>
                    <legend>Послуга</legend>
                    <div className="choice-row">
                      {serviceList().map((id) => {
                        const item = services[id];
                        return (
                          <label key={id} className={draft.serviceId === id ? 'choice is-on' : 'choice'}>
                            <input
                              type="radio"
                              name="service"
                              value={id}
                              checked={draft.serviceId === id}
                              onChange={() => selectService(id)}
                            />
                            <span className="choice-name">{item.name}</span>
                            <span className="choice-meta">
                              {formatMoney(item.pricePerHour)}/год · до {item.capacity} гостей
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>

                  <fieldset>
                    <legend>Дата</legend>
                    <div className="calendar">
                      <div className="calendar-nav">
                        <button
                          type="button"
                          className="icon-btn"
                          aria-label="Попередній місяць"
                          disabled={previousLast < now.isoDate}
                          onClick={() => setCursor(previousMonth)}
                        >
                          ‹
                        </button>
                        <p className="calendar-title">{formatMonthTitle(cursor.year, cursor.month)}</p>
                        <button
                          type="button"
                          className="icon-btn"
                          aria-label="Наступний місяць"
                          disabled={nextFirst > maxDate}
                          onClick={() => setCursor(nextMonth)}
                        >
                          ›
                        </button>
                      </div>
                      <div className="calendar-grid" role="grid" aria-label="Календар">
                        {WEEKDAYS.map((day) => (
                          <span key={day} className="weekday" role="columnheader">
                            {day}
                          </span>
                        ))}
                        {cells.map((iso, index) => {
                          if (!iso) return <span key={`empty-${index}`} />;
                          const disabled = iso < now.isoDate || iso > maxDate;
                          const selected = iso === draft.date;
                          const today = iso === now.isoDate;
                          return (
                            <button
                              key={iso}
                              type="button"
                              className={today ? 'day is-today' : 'day'}
                              disabled={disabled}
                              aria-pressed={selected}
                              aria-label={`${formatUkDate(iso)}${today ? ', сьогодні' : ''}${disabled ? ', недоступно' : ', доступно'}${selected ? ', обрано' : ''}`}
                              onClick={() => changeDate(iso)}
                            >
                              {Number(iso.slice(-2))}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </fieldset>

                  <fieldset>
                    <legend>Тривалість</legend>
                    <div className="segment" role="radiogroup" aria-label="Тривалість">
                      {schedule.durations.map((hours) => (
                        <label key={hours} className={draft.duration === hours ? 'segment-item is-on' : 'segment-item'}>
                          <input
                            type="radio"
                            name="duration"
                            value={hours}
                            checked={draft.duration === hours}
                            onChange={() => changeDuration(hours)}
                          />
                          {hoursLabel(hours)}
                        </label>
                      ))}
                    </div>
                  </fieldset>

                  <fieldset>
                    <legend>Кількість гостей</legend>
                    <div className="stepper">
                      <button type="button" className="icon-btn" aria-label="Менше гостей" onClick={() => changeGuests(draft.guests - 1)} disabled={draft.guests <= 1}>
                        <Minus size={18} />
                      </button>
                      <output aria-live="polite">{guestsLabel(draft.guests)}</output>
                      <button
                        type="button"
                        className="icon-btn"
                        aria-label="Більше гостей"
                        onClick={() => changeGuests(draft.guests + 1)}
                        disabled={draft.guests >= capacity}
                      >
                        <Plus size={18} />
                      </button>
                    </div>
                    <p className="hint">Місткість {capacity} гостей. Ставка не залежить від кількості людей.</p>
                    {guestNotice && <p className="notice" role="status">{guestNotice}</p>}
                  </fieldset>

                  <fieldset>
                    <legend>Початок</legend>
                    {!draft.serviceId && <p className="hint">Спочатку оберіть чан або сауну — вільні години в кожної послуги свої.</p>}
                    {draft.serviceId && (
                      <>
                        <div className="slots">
                          {hours.map((hour) => {
                            const state = slotState(draft.serviceId!, draft.date, draft.duration, hour, now, bookings);
                            const interval = formatInterval(hour, draft.duration);
                            const reason = state === 'past' ? 'минула' : state === 'busy' ? 'зайнято' : '';
                            return (
                              <button
                                key={hour}
                                type="button"
                                className="slot"
                                disabled={state !== 'free'}
                                aria-pressed={draft.startHour === hour}
                                aria-label={reason ? `${interval}, ${reason}` : `${interval}, вільно`}
                                onClick={() => {
                                  setTimeNotice('');
                                  setStepError('');
                                  setDraft((current) => ({ ...current, startHour: hour }));
                                }}
                              >
                                <span>{formatHour(hour)}</span>
                                {reason && <span className="slot-note">{reason}</span>}
                              </button>
                            );
                          })}
                        </div>
                        {freeCount === 0 && (
                          <p className="notice" role="status">
                            На цю дату вільних годин немає. Оберіть іншу дату.
                          </p>
                        )}
                      </>
                    )}
                    {timeNotice && (
                      <p className="notice" role="status">
                        {timeNotice}
                      </p>
                    )}
                    <p className="hint">
                      Години з {formatHour(schedule.openHour)} до {formatHour(schedule.closeHour)}. Демо-заявка з цього браузера теж займає слот.
                    </p>
                  </fieldset>
                  {stepError && (
                    <p className="form-error" role="alert">
                      {stepError}
                    </p>
                  )}
                </div>
              )}

              {step === 2 && (
                <div className="step-body">
                  <div className="mobile-inline-summary">
                    <SummaryList draft={draft} total={total} />
                  </div>
                  <label className="field">
                    <span>Ім’я</span>
                    <input
                      ref={nameRef}
                      name="name"
                      autoComplete="name"
                      value={draft.name}
                      maxLength={60}
                      aria-invalid={nameError ? true : undefined}
                      aria-describedby={nameError ? nameErrorId : undefined}
                      onChange={(event) => {
                        setDraft((current) => ({ ...current, name: event.target.value }));
                        setNameError('');
                      }}
                    />
                  </label>
                  {nameError && (
                    <p className="form-error" id={nameErrorId} role="alert">
                      {nameError}
                    </p>
                  )}
                  <label className="field">
                    <span>Телефон</span>
                    <input
                      ref={phoneRef}
                      name="tel"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      placeholder="+380 67 123 45 67"
                      value={draft.phone}
                      aria-invalid={phoneError ? true : undefined}
                      aria-describedby={phoneError ? phoneErrorId : undefined}
                      onChange={(event) => {
                        setDraft((current) => ({ ...current, phone: event.target.value }));
                        setPhoneError('');
                      }}
                    />
                  </label>
                  {phoneError && (
                    <p className="form-error" id={phoneErrorId} role="alert">
                      {phoneError}
                    </p>
                  )}
                  <label className="field">
                    <span>Коментар, за бажанням</span>
                    <textarea
                      name="comment"
                      rows={3}
                      maxLength={400}
                      value={draft.comment}
                      onChange={(event) => setDraft((current) => ({ ...current, comment: event.target.value }))}
                    />
                  </label>
                  <button type="button" className="text-btn" onClick={() => setStep(1)}>
                    Назад до часу
                  </button>
                </div>
              )}

              {step === 3 && result && (
                <div className="step-body result-body">
                  <p>Дякуємо, {draft.name.trim()}. Запис створено лише в цьому браузері й не надіслано власнику.</p>
                  <p>Контакти не зберігаються. У пам’яті лишаються послуга, дата, час, гості й сума — обрана година тепер позначена як зайнята.</p>
                  <SummaryList draft={draft} total={result.total} />
                </div>
              )}
            </form>
          </div>

          <aside className="summary" aria-live="polite">
            <p className="kicker">Підсумок</p>
            <SummaryList draft={draft} total={total} />
            <p className="hint">Онлайн-оплати в демо немає. Сума показує, скільки коштувала б процедура за тарифом.</p>
            <button type="submit" form="booking-form" className="btn btn-pine">
              {actionLabel}
            </button>
          </aside>
        </div>

        <div className="mobile-bar" ref={barRef}>
          {showMobileDetails && <SummaryList draft={draft} total={total} />}
          {!showMobileDetails && (
            <p className="mobile-total">
              <span>Повна сума</span>
              <strong>{total == null ? '—' : formatMoney(total)}</strong>
            </p>
          )}
          <button type="submit" form="booking-form" className="btn btn-pine">
            {actionLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function SummaryList({ draft, total }: { draft: Draft; total: number | null }) {
  const service = draft.serviceId ? services[draft.serviceId] : null;
  const interval = draft.startHour == null ? '—' : formatInterval(draft.startHour, draft.duration);
  return (
    <dl className="summary-list">
      <div>
        <dt>Послуга</dt>
        <dd>{service?.name ?? '—'}</dd>
      </div>
      <div>
        <dt>Дата</dt>
        <dd>{formatUkDate(draft.date)}</dd>
      </div>
      <div>
        <dt>Інтервал</dt>
        <dd>{interval}</dd>
      </div>
      <div>
        <dt>Гості</dt>
        <dd>{guestsLabel(draft.guests)}</dd>
      </div>
      <div>
        <dt>Ставка</dt>
        <dd>{service ? `${formatMoney(service.pricePerHour)}/год` : '—'}</dd>
      </div>
      <div className="sum-line">
        <dt>Повна сума</dt>
        <dd>{total == null ? '—' : formatMoney(total)}</dd>
      </div>
    </dl>
  );
}
