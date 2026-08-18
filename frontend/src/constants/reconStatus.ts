export const RECON_STATUS = {
  NOT_STARTED: 'not_started',
  IN_PROGRESS: 'in_progress',
  FLAGGED: 'flagged',
  READY_FOR_REVIEW: 'ready_for_review',
  CERTIFIED: 'certified',
} as const

export type ReconStatus = (typeof RECON_STATUS)[keyof typeof RECON_STATUS]

export const RECON_STATUS_ORDER: ReconStatus[] = [
  RECON_STATUS.NOT_STARTED,
  RECON_STATUS.IN_PROGRESS,
  RECON_STATUS.FLAGGED,
  RECON_STATUS.READY_FOR_REVIEW,
  RECON_STATUS.CERTIFIED,
]

export const RECON_STATUS_LABELS: Record<ReconStatus, string> = {
  [RECON_STATUS.NOT_STARTED]: 'Not Started',
  [RECON_STATUS.IN_PROGRESS]: 'In Progress',
  [RECON_STATUS.FLAGGED]: 'Flagged',
  [RECON_STATUS.READY_FOR_REVIEW]: 'Ready for Review',
  [RECON_STATUS.CERTIFIED]: 'Certified',
}

export const RECON_STATUS_BADGE_VARIANT: Record<
  ReconStatus,
  'default' | 'secondary' | 'destructive' | 'outline'
> = {
  [RECON_STATUS.NOT_STARTED]: 'outline',
  [RECON_STATUS.IN_PROGRESS]: 'secondary',
  [RECON_STATUS.FLAGGED]: 'destructive',
  [RECON_STATUS.READY_FOR_REVIEW]: 'secondary',
  [RECON_STATUS.CERTIFIED]: 'default',
}
