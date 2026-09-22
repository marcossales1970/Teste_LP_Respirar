import { getBrandCatalog } from "./brand-profile";

export type EditorialFunction = "alc" | "aut" | "pro";

export type ProductionTarget = {
  id: string;
  publico: string;
  type: EditorialFunction;
  gatilho: string;
  fecho: string;
  canal: "CONFIG_REQUIRED";
  avatarId: string;
};

export const rotationOrder: EditorialFunction[] = ["alc", "aut", "pro"];

const defaultAvatarId = getBrandCatalog().profile.avatar.activeId;

/** Avatares liberados para render. IDs suspensos ficam fora ate nova aprovacao visual. */
export const avatarRotation = [defaultAvatarId].filter(
  (id) => !getBrandCatalog().profile.avatar.suspendedIds.includes(id),
);

export function isActiveAvatarId(avatarId: string): boolean {
  return avatarRotation.includes(avatarId);
}

export function assertActiveAvatarId(avatarId: string): void {
  if (!isActiveAvatarId(avatarId)) throw new Error(`Avatar suspenso: ${avatarId}`);
}

export function selectRotatedAvatar(itemIndex: number): string {
  return avatarRotation[itemIndex % avatarRotation.length] ?? defaultAvatarId;
}

const targetThemes = getBrandCatalog().targets.themes;

const fechamentos = getBrandCatalog().targets.fechamentos;

export const productionTargets: ProductionTarget[] = targetThemes.flatMap((theme) =>
  rotationOrder.map((type) => ({
    id: `${theme.slug}-${type}`,
    publico: theme.slug,
    type,
    gatilho: theme.gatilhos[type],
    fecho: fechamentos[type],
    canal: "CONFIG_REQUIRED",
    avatarId: defaultAvatarId,
  })),
);

export function getProductionTarget(id: string): ProductionTarget | undefined {
  return productionTargets.find((target) => target.id === id);
}

export function selectRotatedTarget(themeSlug: string, itemIndex: number): ProductionTarget | undefined {
  const type = rotationOrder[itemIndex % rotationOrder.length];
  return getProductionTarget(`${themeSlug}-${type}`);
}

