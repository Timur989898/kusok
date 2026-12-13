/** Error codes shared by domain rules and the API. Texts for them live in app/shared/copy. */
export type ErrorCode =
  | 'COLLECTION_NOT_FOUND'
  | 'UNKNOWN_PERSON'
  | 'COLLECTION_CLOSED'
  | 'WRONG_STATUS'
  | 'NOT_HOST'
  | 'PIZZA_NOT_FOUND'
  | 'PIZZA_LIMIT'
  | 'PIZZA_NOT_EMPTY'
  | 'UNKNOWN_MENU_ITEM'
  | 'HALF_NOT_ALLOWED'
  | 'HALF_NOT_EMPTY'
  | 'EMPTY_HALF_EXISTS'
  | 'EMPTY_PIZZA_EXISTS'
  | 'FREE_SLOTS_EXIST'
  | 'EMPTY_CART'
  | 'UNKNOWN_SLICE'
  | 'SLICE_TAKEN'
  | 'SLICE_CHANGED'
  | 'STORAGE_FAILED'
  | 'PARTICIPANT_LIMIT'
  | 'DEADLINE_OUT_OF_RANGE'
  | 'NOT_A_PARTICIPANT'
  | 'ALREADY_HOST'
  | 'CLOCK_BACKWARDS'
  | 'INVALID_DURATION'
  | 'TITLE_TOO_LONG'
  | 'INVALID_NAME'
  | 'NOTE_TOO_LONG'
  | 'INVALID_EMOJI'
  | 'EMOJI_TAKEN'

export interface DomainError {
  readonly code: ErrorCode
  readonly details?: Readonly<Record<string, unknown>>
}

export type Result<T> =
  { readonly ok: true; readonly data: T } | { readonly ok: false; readonly error: DomainError }

export const ok = <T>(data: T): Result<T> => ({ ok: true, data })

export const fail = <T = never>(
  code: ErrorCode,
  details?: Readonly<Record<string, unknown>>,
): Result<T> => ({ ok: false, error: details ? { code, details } : { code } })
