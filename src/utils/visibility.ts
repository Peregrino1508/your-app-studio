export type AccessMode = 'both' | 'private_only' | 'public_only' | 'specific_only';
export type AreaVisibility = 'public' | 'private' | 'both';

export const isUserSpecificVisibility = (visibility?: string | null) =>
  Boolean(visibility?.startsWith('user_specific'));

export const isAssignedOnlyVisibility = (visibility?: string | null) =>
  visibility === 'user_specific';

export const hasSpecificVisibility = (visibility?: string | null) =>
  isUserSpecificVisibility(visibility);

export const normalizeVisibilityForArea = (visibility?: string | null): AreaVisibility => {
  switch (visibility) {
    case 'both':
    case 'user_specific_both':
      return 'both';
    case 'private':
    case 'user_specific':
    case 'user_specific_private':
      return 'private';
    case 'public':
    case 'user_specific_public':
    default:
      return 'public';
  }
};

export const getEffectiveVideoVisibility = (
  videoVisibility?: string | null,
  channelVisibility?: string | null
): AreaVisibility => {
  if (videoVisibility && videoVisibility !== 'channel') {
    return normalizeVisibilityForArea(videoVisibility);
  }

  return normalizeVisibilityForArea(channelVisibility || 'public');
};

export const getEffectiveSpecificVisibility = (
  videoVisibility?: string | null,
  channelVisibility?: string | null
) => {
  if (videoVisibility && videoVisibility !== 'channel') {
    return hasSpecificVisibility(videoVisibility);
  }

  return hasSpecificVisibility(channelVisibility);
};

export const canAccessUserSpecificChannel = (
  channelVisibility: string | undefined | null,
  accessMode: AccessMode,
  isAssigned: boolean,
  isAdmin: boolean
) => {
  if (isAdmin) return true;
  // Specific-only users can ONLY see individually assigned channels marked as specific.
  if (accessMode === 'specific_only') return isAssigned && hasSpecificVisibility(channelVisibility);
  if (isAssigned || !isUserSpecificVisibility(channelVisibility)) return true;
  if (isAssignedOnlyVisibility(channelVisibility)) return false;

  const areaVisibility = normalizeVisibilityForArea(channelVisibility);
  if (areaVisibility === 'both') return true;
  if (areaVisibility === 'public') return accessMode === 'public_only' || accessMode === 'both';
  return accessMode === 'private_only' || accessMode === 'both';
};

export const uniqueById = <T extends { id: string }>(items: T[]) =>
  Array.from(new Map(items.map((item) => [item.id, item])).values());