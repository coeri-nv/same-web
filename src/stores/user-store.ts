import { create } from 'zustand'

/**
 * Dados mínimos do usuário logado exibidos no header.
 *
 * O Better Auth `useSession()` pode retornar dados desatualizados depois de
 * um `PUT /perfil` porque cacheia a sessão internamente. Este store é
 * atualizado diretamente pelo frontend (profile page, login, aceitar-convite)
 * e lido pelo Header, garantindo que nome/email reflitam a edição imediatamente.
 *
 * O store é populado no sign-in / aceitar-convite e limpo no logout.
 */
interface HeaderUser {
  email: string
  name: string
}

interface UserState {
  setUser: (user: HeaderUser | null) => void
  user: HeaderUser | null
}

export const useUserStore = create<UserState>((set) => ({
  setUser: (user) => set({ user }),
  user: null,
}))
