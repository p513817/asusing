import {mockProvider} from '../providers/mockProvider'
import type {ClubProvider} from '../providers/contract'
import {authService} from './authService'
import {courseService} from './courseService'
import {activityService} from './activityService'

export {mockProvider}
export {conflicts} from './scheduleConflictService'
export function create(provider: ClubProvider) {
  return {
    auth: authService(provider),
    courses: courseService(),
    activities: activityService(),
    state: provider,
    drafts: provider.drafts
  }
}
