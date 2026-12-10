const asset = (file: string) => `${import.meta.env.BASE_URL}${file}`;

export const brand = {
  name: 'Тепло Карпат',
  title: 'Карпатський чан і сауна',
  lead: 'Гарячий чан просто неба й приватна сауна з видом на ліс',
} as const;

export const schedule = {
  timeZone: 'Europe/Kyiv',
  openHour: 10,
  closeHour: 22,
  slotStepHours: 1,
  durations: [2, 3, 4] as const,
  horizonDays: 90,
} as const;

export const services = {
  chan: {
    id: 'chan',
    name: 'Чан',
    kicker: 'Просто неба',
    pricePerHour: 1000,
    capacity: 6,
    minHours: 2,
    description:
      'Окремий дров’яний чан на терасі. Вода тримає жар, навколо сніг, хвоя й гори. У цьому демо чан розрахований на компанію до шести гостей, щонайменше на дві години.',
    heroImage: asset('images/chan-evening.webp'),
    image: asset('images/chan-day.webp'),
    heroAlt: 'Вечірній дерев’яний чан на терасі: пара над водою, двоє гостей і засніжені гори',
    alt: 'Денний чан на засніженій терасі з видом на карпатський ліс',
    heroPosition: 'center 70%',
    imagePosition: 'center 72%',
    fallback: '#3d2b22',
    cta: 'Обрати час для чана',
  },
  sauna: {
    id: 'sauna',
    name: 'Сауна',
    kicker: 'У дерев’яному теплі',
    pricePerHour: 900,
    capacity: 8,
    minHours: 2,
    description:
      'Приватна дерев’яна сауна з піччю та вікном на ліс. Світло бурштинове, жар спокійний. У демо сауна вміщує до восьми гостей і має власний розклад, окремий від чана.',
    heroImage: asset('images/sauna-interior.webp'),
    image: asset('images/sauna-interior.webp'),
    heroAlt: 'Дерев’яна сауна з піччю, бурштиновим світлом і вікном на засніжений ліс',
    alt: 'Інтер’єр дерев’яної сауни з піччю та вікном на засніжений ліс',
    heroPosition: '62% center',
    imagePosition: '62% center',
    fallback: '#8a5a32',
    cta: 'Обрати час для сауни',
  },
} as const;

export type ServiceId = keyof typeof services;

export type BusyRule = { dayOffset: number; start: number; end: number };

/** Умовні зайняті інтервали на найближчі дні. Для кожної послуги свої. */
export const demoBusy: Record<ServiceId, readonly BusyRule[]> = {
  chan: [
    { dayOffset: 0, start: 12, end: 14 },
    { dayOffset: 0, start: 18, end: 20 },
    { dayOffset: 1, start: 11, end: 13 },
    { dayOffset: 1, start: 16, end: 19 },
    { dayOffset: 2, start: 14, end: 18 },
    { dayOffset: 4, start: 10, end: 12 },
  ],
  sauna: [
    { dayOffset: 0, start: 10, end: 12 },
    { dayOffset: 0, start: 15, end: 17 },
    { dayOffset: 1, start: 13, end: 16 },
    { dayOffset: 2, start: 19, end: 21 },
    { dayOffset: 3, start: 11, end: 14 },
  ],
};

export const gallery = [
  {
    src: asset('images/chan-evening.webp'),
    alt: 'Вечірній чан на терасі — ілюстрація для демо',
    position: 'center 70%',
    fallback: '#3d2b22',
    caption: 'Вечірній чан',
  },
  {
    src: asset('images/sauna-interior.webp'),
    alt: 'Інтер’єр сауни — ілюстрація для демо',
    position: '62% center',
    fallback: '#8a5a32',
    caption: 'Сауна',
  },
  {
    src: asset('images/chan-day.webp'),
    alt: 'Денний чан на засніженій терасі — ілюстрація для демо',
    position: 'center 72%',
    fallback: '#8ea4b5',
    caption: 'Денний чан',
  },
] as const;

/**
 * Реальні контакти, адресу й відгуки підставляйте тут.
 * Поки значення порожні, сайт не вигадує телефон, адресу чи відгуки.
 */
export const owner = {
  address: null as string | null,
  phone: null as string | null,
  messengerUrl: null as string | null,
  messengerLabel: 'Написати',
  reviews: [] as { name: string; text: string }[],
};

export const howTo = [
  {
    title: 'Оберіть послугу',
    text: 'На першому екрані натисніть час для чана або сауни. Загальна кнопка в шапці дає вибрати послугу вже у вікні.',
  },
  {
    title: 'Знайдіть вільну годину',
    text: 'Вкажіть дату, тривалість і кількість гостей. Минулі й зайняті години не обираються, повна сума видна одразу.',
  },
  {
    title: 'Залиште заявку',
    text: 'Ім’я й український номер потрібні для кроку контактів. У демо заявка лишається в цьому браузері й не надсилається власнику.',
  },
] as const;
