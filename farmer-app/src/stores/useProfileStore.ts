import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { ROLE_PROFILES, useUserStore, type AppRole, type RoleProfile } from '@/stores/useUserStore'

export type ProfileEdits = {
  name?: string
  place?: string
  phone?: string
  /** Base64 data URL of the uploaded photo, or null for the default photo. */
  avatar?: string | null
}

interface ProfileStore {
  edits: Partial<Record<AppRole, ProfileEdits>>
  saveEdits: (role: AppRole, edits: ProfileEdits) => void
  resetEdits: (role: AppRole) => void
}

export const useProfileStore = create<ProfileStore>()(
  persist(
    (set) => ({
      edits: {},
      saveEdits: (role, edits) =>
        set((state) => ({
          edits: { ...state.edits, [role]: { ...state.edits[role], ...edits } },
        })),
      resetEdits: (role) =>
        set((state) => {
          const next = { ...state.edits }
          delete next[role]
          return { edits: next }
        }),
    }),
    { name: 'freshfarm-profiles' },
  ),
)

/** Base demo profile with the saved edits of this role applied. */
export function mergeProfile(role: AppRole, edits?: ProfileEdits | null): RoleProfile {
  const base = ROLE_PROFILES[role] ?? ROLE_PROFILES.farmer
  return {
    ...base,
    name: edits?.name?.trim() || base.name,
    place: edits?.place?.trim() || base.place,
    avatar: edits?.avatar ?? base.avatar,
  }
}

export function useProfilePhone(role: AppRole): string {
  return useProfileStore((s) => s.edits[role]?.phone ?? '')
}

/** Profile of the role that is active in the app, with saved edits applied. */
export function useActiveProfileDetails(): RoleProfile {
  const role = useUserStore((s) => s.role)
  const edits = useProfileStore((s) => s.edits[role])
  return mergeProfile(role, edits)
}
