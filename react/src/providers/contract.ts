export type Role = 'admin' | 'member'
export type Identity = {role: Role; user: string}
export type Accounts = {groups: string[][]; off: string[]; retired: string[]}
export type Admin = {user: string; password: string}
export type Scope = (group: string | undefined) => boolean
// Named tuple positions preserve the legacy storage layout.
export type Question = {
  title: string
  kind: '單選' | '複選' | '簡答' | '短文字' | '日期' | '連結' | '下拉' | '評分'
  opts: string[]
  max?: number
  must: boolean
}
export type Course = readonly [
  date: string, title: string, kind?: string, scope?: string,
  outline?: string, questions?: Question[]
]
export type Activity = readonly [
  date: string, title: string, scope: string, poll?: number | null,
  style?: number, subtitle?: string, from?: string, to?: string,
  place?: string | null, description?: string, removed?: boolean,
  form?: number | null, teacherIds?: string[] | null
]
export type BrowserStore = Pick<Storage,'getItem'|'setItem'|'removeItem'>
export type LoginStats = {last: Map<string,number>; daily: Map<string,number>}

// Synchronous contract for the local demo. Remote operations need async UI handling.
export interface ClubProvider {
  signIn(accounts: Accounts, user: string, password: string): Identity | null
  reservedUser: string
  loginStats(): LoginStats
  recordLogin(user: string, timestamp: number): boolean
  seenVersion(user: string): string | null
  markVersionSeen(user: string, tag: string): void
  load(): unknown
  isStale(): boolean
  save(state: unknown): boolean
  reset(): boolean
  drafts: {
    read(key: string): string | null
    write(key: string, data: string): boolean
    remove(key: string): boolean
  }
}
