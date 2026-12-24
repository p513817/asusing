export type Role = 'admin' | 'member'
export type Identity = {role: Role; user: string}
export type Accounts = {groups: string[][]; off: string[]; retired: string[]}
export type Admin = {user: string; password: string}
export type Scope = (group: string | undefined) => boolean
export type Course = [string, string, string?, string?, ...unknown[]]
export type Activity = [string, string, string, ...unknown[]]
export type BrowserStore = Pick<Storage,'getItem'|'setItem'|'removeItem'>

// Synchronous contract for the local demo. Remote operations need async UI handling.
export interface ClubProvider {
  signIn(accounts: Accounts, user: string, password: string): Identity | null
  reservedUser: string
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
