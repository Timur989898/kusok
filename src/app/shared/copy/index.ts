import type { DomainError, ErrorCode } from '@/domain'

// All user-facing texts live here (see CLAUDE.md → Интерфейс): fact first, joke second,
// never at someone's expense, one joke per screen.

const errors = {
  COLLECTION_NOT_FOUND: 'Такого сбора нет. Может, его стёрли ластиком.',
  UNKNOWN_PERSON: 'Сначала выбери, кто ты, — вверху «Я —».',
  COLLECTION_CLOSED: 'Сбор уже закрыт — звонок прозвенел.',
  WRONG_STATUS: 'Сейчас так нельзя: у сбора другой статус.',
  NOT_HOST: 'Это может только хост.',
  PIZZA_NOT_FOUND: 'Этой пиццы уже нет.',
  PIZZA_LIMIT: 'Уже 10 пицц. Не облопаетесь? Для большего — второй сбор.',
  PIZZA_NOT_EMPTY: 'В пицце уже есть чьи-то куски — удалить нельзя.',
  UNKNOWN_MENU_ITEM: 'Такой пиццы нет в меню.',
  HALF_NOT_ALLOWED: 'Гавайскую половинкой не делают — ананас неделим.',
  HALF_NOT_EMPTY: 'В этой половине уже есть куски — начинку не поменять.',
  EMPTY_HALF_EXISTS: 'Сначала займите свободную половину — выбери ей начинку.',
  EMPTY_PIZZA_EXISTS: 'На доске уже есть пустая пицца — начни с неё.',
  FREE_SLOTS_EXIST: 'Такая начинка уже есть, и в ней свободно — бери куски там.',
  EMPTY_CART: 'Корзина пустая — сначала выбери куски.',
  UNKNOWN_SLICE: 'Такого куска нет.',
  SLICE_TAKEN: 'Кто-то успел раньше: часть кусков уже занята. Поправь выбор.',
  PARTICIPANT_LIMIT: 'Нас уже 30 — тетрадка кончилась. Создай новый сбор, если хочешь пиццы.',
  DEADLINE_OUT_OF_RANGE: 'Срок — от минуты до 12 часов вперёд.',
  NOT_A_PARTICIPANT: 'Передать роль можно только тому, у кого есть куски в заказе.',
  ALREADY_HOST: 'Ты и так хост.',
  CLOCK_BACKWARDS: 'Время только вперёд — машину времени ещё не изобрели.',
  INVALID_DURATION: 'Сбор длится от 1 до 12 часов.',
  TITLE_TOO_LONG: 'Название длинновато — до 60 символов.',
  INVALID_NAME: 'Нужно имя, до 30 символов.',
  NOTE_TOO_LONG: 'Подпись покороче — до 60 символов.',
  INVALID_EMOJI: 'Выбери эмодзи.',
  EMOJI_TAKEN: 'Этот эмодзи уже занят — выбери другой.',
} satisfies Record<ErrorCode, string>

export const copy = {
  common: {
    close: 'Закрыть',
    cancel: 'Отмена',
    back: 'Назад',
  },
  countdown: {
    label: 'До звонка',
    over: 'Звонок!',
  },
  me: {
    label: 'Я —',
    sheetTitle: 'Кто ты сегодня?',
    you: 'это ты',
    switched: (name: string) => `Теперь ты — ${name}`,
    addPerson: '+ человек',
  },
  addPerson: {
    title: 'Новенький в классе',
    name: 'Имя',
    note: 'Подпись',
    notePlaceholder: 'Например: «ест только корочки»',
    emoji: 'Эмодзи — им будут помечены твои куски',
    submit: 'Добавить и стать им',
    added: (name: string) => `${name} в классе! Теперь ты — ${name}`,
  },
  dev: {
    open: 'Панель проверки',
    title: 'Панель проверки',
    time: 'Время сбора',
    plus10: '+10 мин',
    plus60: '+1 ч',
    minuteLeft: 'За минуту до звонка',
    toBell: 'К звонку',
    noCollection: 'Открой сбор, чтобы двигать его время.',
    notOpen: 'Сбор уже закрыт — время больше не двигается.',
    advanced: 'Время перемотано',
    reset: 'Сбросить всё',
    resetConfirm: 'Точно? Все сборы и новенькие пропадут.',
    resetYes: 'Да, стереть',
    resetDone: 'Тетрадка чистая',
  },
  pages: {
    collections: { title: 'Сборы' },
    newCollection: { title: 'Новый сбор' },
    collection: { title: 'Сбор' },
  },
  errors,
} as const

export const errorText = (error: DomainError): string => errors[error.code]
