import type {Admin, BrowserStore, ClubProvider} from './contract'

export function mockProvider(key: string, admin: Admin,
  persistent: () => BrowserStore, session: () => BrowserStore): ClubProvider {
  // Access storage lazily: even resolving window.localStorage can throw.
  function attempt(action: () => void) {
    try { action(); return true } catch { return false }
  }
  // Compare the original bytes so legacy records need no revision field.
  let snapshot: string | null = null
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
    reset: () => attempt(() => write(null)),
    drafts: {
      read(name) {
        try { return session().getItem(name) } catch { return null }
      },
      write: (name, value) => attempt(() => session().setItem(name, value)),
      remove: name => attempt(() => session().removeItem(name))
    }
  }
}
