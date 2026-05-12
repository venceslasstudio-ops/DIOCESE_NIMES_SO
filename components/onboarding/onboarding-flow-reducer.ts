export type OnboardingStep = 1 | 2 | 3 | 4

export type NotifPermissionState = 'pending' | 'granted' | 'denied' | 'unsupported' | 'skipped'

export interface OnboardingState {
  step: OnboardingStep
  paroisseId: number | null
  notifPermission: NotifPermissionState
  cguChecked: boolean
  confChecked: boolean
}

export type OnboardingAction =
  | { type: 'NEXT' }
  | { type: 'PREV' }
  | { type: 'SET_PAROISSE'; id: number | null }
  | { type: 'SET_NOTIF_PERMISSION'; state: NotifPermissionState }
  | { type: 'SET_CGU'; checked: boolean }
  | { type: 'SET_CONF'; checked: boolean }
  | { type: 'SKIP_ALL' }

export function onboardingReducer(
  state: OnboardingState,
  action: OnboardingAction,
): OnboardingState {
  switch (action.type) {
    case 'NEXT': {
      const next = (state.step + 1) as OnboardingStep
      if (next > 4) return state
      return { ...state, step: next }
    }
    case 'PREV': {
      const prev = (state.step - 1) as OnboardingStep
      if (prev < 1) return state
      return { ...state, step: prev }
    }
    case 'SET_PAROISSE':
      return { ...state, paroisseId: action.id }
    case 'SET_NOTIF_PERMISSION':
      return { ...state, notifPermission: action.state }
    case 'SET_CGU':
      return { ...state, cguChecked: action.checked }
    case 'SET_CONF':
      return { ...state, confChecked: action.checked }
    case 'SKIP_ALL':
      return state
    default:
      return state
  }
}

export function getInitialState(initialStep: OnboardingStep): OnboardingState {
  return {
    step: initialStep,
    paroisseId: null,
    notifPermission: 'pending',
    cguChecked: false,
    confChecked: false,
  }
}
