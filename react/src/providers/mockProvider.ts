import type {Admin, BrowserStore, ClubProvider, LoginStats} from './contract'

export function mockProvider(key: string, admin: Admin,
  persistent: () => BrowserStore, session: () => BrowserStore): ClubProvider {
  // Access storage lazily: even resolving window.localStorage can throw.
  function attempt(action: () => void) {
    try { action(); return true } catch { return false }
  }
  // Compare the original bytes so legacy records need no revision field.
  let snapshot: string | null = null
  // Keep logins independent of the editable club snapshot in other tabs.
  const loginKey = key + ':logins'
  const versionKey = (user: string) => key + ':version:' + user
  const unsavedVersions = new Map<string,string>()
  function loginStats(): LoginStats {
    try {
      const data = JSON.parse(persistent().getItem(loginKey) ?? '{}')
      const last = new Map<string,number>(data.last)
      const daily = new Map<string,number>(data.daily)
      for (const [user, t] of last) {
        if (typeof user !== 'string' || !Number.isSafeInteger(t) || t < 0 || t > 8e15) last.delete(user)
      }
      for (const [day, n] of daily) {
        if (!Number.isSafeInteger(n) || n < 1) daily.delete(day)
      }
      return {last, daily}
    } catch { return {last:new Map(), daily:new Map()} }
  }
  function isStale() {
    try { return (persistent().getItem(key) ?? null) !== snapshot }
    catch { return false }
  }
  function write(value: string | null) {
    const store = persistent()
    if ((store.getItem(key) ?? null) !== snapshot) throw Error('Stale state')
    if (value === null) store.removeItem(key)
    else store.setItem(key, value)
    snapshot = value
  }
  return {
    isStale,
    seenVersion(user) {
      const pending = unsavedVersions.get(user)
      if (pending) return pending
      try { return persistent().getItem(versionKey(user)) }
      catch { return null }
    },
    markVersionSeen(user, tag) {
      if (attempt(() => persistent().setItem(versionKey(user), tag))) unsavedVersions.delete(user)
      else unsavedVersions.set(user, tag)
    },
    loginStats,
    recordLogin(user, timestamp) {
      return attempt(() => {
        const {last, daily} = loginStats()
        const day = (offset: number) => new Date(timestamp + 28800000 - offset*86400000).toISOString().slice(0,10)
        last.set(user, timestamp)
        daily.set(day(0), (daily.get(day(0)) ?? 0) + 1)
        const start = day(6)
        for (const date of daily.keys()) if (date < start) daily.delete(date)
        persistent().setItem(loginKey, JSON.stringify({last:[...last], daily:[...daily]}))
      })
    },
    reservedUser: admin.user,
    signIn(accounts, user, password) {
      if (!user || !password) return null
      if (user === admin.user)
        return password === admin.password ? {role:'admin', user} : null
      if (password !== user || accounts.off.includes(user) ||
          accounts.retired.includes(user) || !accounts.groups.some(group => group.includes(user))) return null
      return {role:'member', user}
    },
    load() {
      try {
        snapshot = persistent().getItem(key) ?? null
        return JSON.parse(snapshot ?? 'null')
      } catch { return null }
    },
    save: state => attempt(() => write(JSON.stringify(state))),
    reset: () => attempt(() => { write(null); persistent().removeItem(loginKey) }),
    drafts: {
      read(name) {
        try { return session().getItem(name) } catch { return null }
      },
      write: (name, value) => attempt(() => session().setItem(name, value)),
      remove: name => attempt(() => session().removeItem(name))
    }
  }
}
