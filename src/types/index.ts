// ============================================================
// Respira — TypeScript Types
// ============================================================

export interface UserProfile {
  cigarettesPerDay: number
  packPrice: number
  cigarettesPerPack: number
  lastSmoked: string // ISO date
  quitReason: string
  triggers: string[]
  mode: 'quit' | 'reduce'
  startDate: string // ISO date (quando começou a usar o app)
  name?: string
}

export type StrategyId = 'respirar' | 'agua' | 'ambiente' | 'andar' | 'apoio' | 'outra'
export type StrategyFeedback = 'sim' | 'nao' | 'nao-sei'

export interface CravingLog {
  id: string
  timestamp: string // ISO date
  trigger: string
  intensity: 1 | 2 | 3 | 4 | 5
  resisted: boolean
  notes?: string
  mood?: string
  durationMinutes?: number
  where?: string
  strategy?: StrategyId
  strategyFeedback?: StrategyFeedback
  intensityUnreported?: boolean
}

export interface RelapseLog {
  id: string
  timestamp: string // ISO date
  previousStreakDays: number
  previousStreakHours: number
  whatHappened: string
  mood: string
  where: string
  wasAutomatic: boolean
  automaticUnreported?: boolean
  whatCouldHelp: string
}

export interface SmokingStats {
  smokeFreeSeconds: number
  moneySaved: number
  cigarettesAvoided: number
  currentStreakDays: number
  bestStreakDays: number
}

export interface AppSettings {
  theme: 'dark' | 'light'
  motivationalName?: string
  notificationsEnabled?: boolean
  reminderTime?: string
  lastReminderDate?: string
  patternAlertsEnabled?: boolean
  lastPatternAlertDate?: string
  hasCompletedOnboarding: boolean
  lastNotifiedMilestone?: number
}

export interface DailyLog {
  date: string // YYYY-MM-DD
  cravings: number
  resisted: number
  relapsed: number
}

/** Dados opcionais declarados pela pessoa, nunca prescritos pelo app. */
export interface QuitPlan {
  targetDate: string
  reason: string
  strategies: Record<string, string>
  support: string
  nextAppointment: string
}

export interface TreatmentRecord {
  id: string
  name: string
  kind: 'medicamento' | 'reposicao' | 'outro'
  startDate: string
  endDate: string
  instructions: string
}

export interface DailyCheckIn {
  date: string
  cigarettes?: number
  symptoms: string[]
  medication: 'conforme' | 'parcial' | 'nao' | 'nao-informado'
  notes: string
}

export interface AppData {
  profile: UserProfile | null
  settings: AppSettings
  cravingLogs: CravingLog[]
  relapseLogs: RelapseLog[]
  dailyLogs: DailyLog[]
  quitPlan?: QuitPlan | null
  treatments?: TreatmentRecord[]
  checkIns?: DailyCheckIn[]
  version: string
  schemaVersion: number
  exportedAt?: string
}

export type TriggerType =
  | 'cafe'
  | 'apos-refeicao'
  | 'estresse'
  | 'ansiedade'
  | 'tedio'
  | 'trabalho'
  | 'discussao'
  | 'alcool'
  | 'antes-dormir'
  | 'acordar'
  | 'social'
  | 'dirigindo'
  | 'outro'

export type MoodType =
  | 'ansioso'
  | 'estressado'
  | 'entediado'
  | 'triste'
  | 'com-raiva'
  | 'feliz'
  | 'cansado'
  | 'normal'
  | 'outro'
