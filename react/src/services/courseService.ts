import type {Course, Scope} from '../providers/contract'

export function courseService() {
  return {
    visible(row: Course | undefined, detail: {standalone?: boolean; removed?: boolean; cancel?: boolean}, admin: boolean, allowed: Scope) {
      return !!row && !detail.standalone && !detail.removed && (admin || !detail.cancel) && allowed(row[3])
    },
    nearest(rows: Course[], visible: (i: number) => boolean, end: (day: string) => number, now: number) {
      return rows.reduce((best, [date], i) =>
        visible(i) && end(date) > now && (best < 0 || date < rows[best][0]) ? i : best, -1)
    }
  }
}
