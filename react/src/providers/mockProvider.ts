import type {Admin, BrowserStore, ClubProvider} from './contract'

export function mockProvider(key: string, admin: Admin,
  persistent: () => BrowserStore, session: () => BrowserStore): ClubProvider {
  // Access storage lazily: even resolving window.localStorage can throw.
  function attempt(action: () => void) {
    try { action(); return true } catch { return false }
  }
  return {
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
      try { return JSON.parse(persistent().getItem(key) ?? 'null') } catch { return null }
    },
    save: state => attempt(() => persistent().setItem(key, JSON.stringify(state))),
    reset: () => attempt(() => persistent().removeItem(key)),
    drafts: {
      read(name) {
        try { return session().getItem(name) } catch { return null }
      },
      write: (name, value) => attempt(() => session().setItem(name, value)),
      remove: name => attempt(() => session().removeItem(name))
    }
  }
}
