import type { Access, FieldAccess } from 'payload'

export const ROLES = ['owner', 'admin', 'parts-editor', 'service-advisor', 'content-editor'] as const
export type Role = (typeof ROLES)[number]

type StaffUser = { roles?: Role[] | null } | null | undefined

export const hasRole = (user: StaffUser, ...roles: Role[]): boolean =>
  Boolean(user?.roles?.some((r) => roles.includes(r)))

/** Owner and admin can do everything. */
export const isAdmin = (user: StaffUser) => hasRole(user, 'owner', 'admin')

export const anyone: Access = () => true
export const staffOnly: Access = ({ req }) => Boolean(req.user)
export const adminsOnly: Access = ({ req }) => isAdmin(req.user as StaffUser)

/** Factory: admins plus the listed roles. */
export const rolesOr =
  (...roles: Role[]): Access =>
  ({ req }) =>
    isAdmin(req.user as StaffUser) || hasRole(req.user as StaffUser, ...roles)

/**
 * Public read only for published records; staff see everything (drafts included).
 * Works for collections with a `status` field where hidden statuses are listed.
 */
export const publishedOrStaff =
  (field: string, publicValues: string[]): Access =>
  ({ req }) => {
    if (req.user) return true
    return { [field]: { in: publicValues } }
  }

export const adminFieldOnly: FieldAccess = ({ req }) => isAdmin(req.user as StaffUser)
export const staffFieldOnly: FieldAccess = ({ req }) => Boolean(req.user)
