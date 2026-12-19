import type {Accounts, ClubProvider} from '../providers/contract'

export function authService(provider: ClubProvider) {
  return {
    reservedUser: provider.reservedUser,
    login(accounts: Accounts, user: string, password: string) {
      return provider.signIn(accounts, user.trim(), password)
    }
  }
}
