import type {Activity, Scope} from '../providers/contract'
import type {Slot} from './scheduleConflictService'

export function activityService() {
  return {
    slots(rows: readonly Activity[]): Slot[] {
      return rows.flatMap(([date,title,scope,,,,from,to,place,,removed,,teacherIds],i) =>
        removed ? [] : [{
          id:'event:'+i,date,title,scope,from:from??'',to:to??'',
          place:place??'',teacherIds:teacherIds??[]
        }])
    },
    visible(rows: readonly Activity[], allowed: Scope) {
      return rows.filter(row => !row[10] && allowed(row[2]))
        .sort((a,b) => a[0].localeCompare(b[0]) || String(a[6]).localeCompare(String(b[6])))
    },
    toggle(registrations: Record<number,string[]>, id: number, user: string, save: () => boolean) {
      const previous = registrations[id]
      const list = previous ?? []
      const joined = list.includes(user)
      registrations[id] = joined ? list.filter(value => value !== user) : [...list, user]
      if (save()) return joined ? 'withdrawn' : 'joined'
      if (previous) registrations[id] = previous
      else delete registrations[id]
      return 'failed'
    }
  }
}
