import type {Course, Scope} from '../providers/contract'

export function courseService() {
  return {
    outline(row: Course) { return row[4] ?? '' },
    questions(row?: Course) { return row?.[5] ?? [] },
    visible(row: Course | undefined, detail: {standalone?: boolean; removed?: boolean; cancel?: boolean}, admin: boolean, allowed: Scope) {
      return !!row && !detail.standalone && !detail.removed && (admin || !detail.cancel) && allowed(row[3])
    },
    nearest(rows: readonly Course[], visible: (i: number) => boolean, end: (i: number) => number, now: number, start: (i: number) => number) {
      return rows.reduce((best, _, i) =>
        visible(i) && end(i) > now && (best < 0 || start(i) < start(best)) ? i : best, -1)
    }
  }
}
