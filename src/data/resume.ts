import resumeUrl from 'virtual:resume-pdf'
import { resumeProfile } from './resume-content'

export * from './resume-content'

export const profile = {
  ...resumeProfile,
  resumeUrl,
  avatarUrl: `${import.meta.env.BASE_URL}diana-avatar.png`,
} as const
