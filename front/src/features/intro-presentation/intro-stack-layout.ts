/**
 * Géométrie de la pyramide qui se construit niveau par niveau : une couche par
 * niveau retenu, du plus grand (en bas) au plus petit, et sur la couche courante
 * les éléments du même niveau posés côte à côte. Unités de la scène 3D (700 x 500), avec les mêmes pas que la pyramide complète.
 */
export type StackBox = {
  x: number;
  y: number;
  width: number;
  height: number;
  z: number;
};

const LAYER_WIDTH = 700;
const LAYER_HEIGHT = 500;
const WIDTH_STEP = 80;
const HEIGHT_STEP = 62;

export const STACK_DEPTH = 60;

export const FINAL_STACK_ROTATION_X = 46;
/** Pas de roulis : une ligne de base inclinée dans le plan produit le plus d'effet d'escalier. */
export const FINAL_STACK_ROTATION = 0;

/** Inclinaison X minimale sur un écran peu dense : le texte y est moins écrasé verticalement. */
const MIN_STACK_ROTATION_X = 30;
/** Échelle en pixels physiques à partir de laquelle le texte de la pile est net sans correction. */
const SHARP_PIXEL_SCALE = 0.9;
const MAX_TEXT_BOOST = 1.6;

/** Pixels physiques par unité de la scène : l'échelle de la scène multipliée par la densité de l'écran (2 au plus). */
const physicalScale = (scale: number, pixelRatio: number): number =>
  scale * Math.min(Math.max(pixelRatio, 1), 2);

/** Inclinaison X de la pile : plus douce quand la scène est petite sur un écran peu dense, pour limiter le crénelage du texte. */
export const getIntroStackTilt = (scale: number, pixelRatio: number): number => {
  const blur = Math.min(Math.max((SHARP_PIXEL_SCALE - physicalScale(scale, pixelRatio)) / 0.5, 0), 1);
  return FINAL_STACK_ROTATION_X - (FINAL_STACK_ROTATION_X - MIN_STACK_ROTATION_X) * blur;
};

/** Agrandissement du texte des plaques pour qu'il reste lisible quand la scène est très réduite (1 = aucun). */
export const getIntroTextBoost = (scale: number, pixelRatio: number): number =>
  Math.min(Math.max(SHARP_PIXEL_SCALE / physicalScale(scale, pixelRatio), 1), MAX_TEXT_BOOST);

/**
 * Rabat (en degrés) de la pile au dernier niveau, relatif à son inclinaison : faible, pour que la caméra
 * ne bascule pas brusquement et que les proportions des plaques restent proches de celles des niveaux précédents.
 */
export const LEAF_STACK_PITCH = 10;

/** Rotation (en degrés) autour de l'axe vertical : la pile se tourne légèrement vers la droite de l'écran. */
export const LEAF_STACK_YAW = 0;

/** Décalage (unités de la scène) de la pyramide vers la droite au dernier niveau. */
export const LEAF_STACK_SHIFT_X = 0;

/** Hauteur (unités de la scène) dont les cartes d'activité sont relevées au-dessus de la pile. */
export const LEAF_CARD_LIFT = 110;

/** Contre-rotation X (en degrés) des cartes d'activité : plus faible que l'inclinaison de la pile, elles restent donc un peu penchées. */
export const LEAF_CARD_PITCH = 22;

/** Relève les cartes face au lecteur (rotation X inverse) en gardant l’inclinaison latérale de la pile, pour rester alignées avec les couches. */
export const activityFacingTransform = (level: number): string =>
  `translateZ(${level * STACK_DEPTH}px) rotateX(${-LEAF_CARD_PITCH}deg) translateY(${-LEAF_CARD_LIFT}px)`;

/** Quatre cartes de taille lisible, alignées dans leur propre plan face au lecteur. */
export const activityTypeBox = (index: number, count: number): StackBox => {
  const width = 160;
  const gap = 16;
  return {
    x: (index - (count - 1) / 2) * (width + gap),
    y: 0,
    width,
    height: 150,
    z: 0,
  };
};
const ROW_GAP = 14;
const ROW_HEIGHT_SHARE = 0.62;

/** Couche du niveau `level` (1 pour la formation) : concentrique, plus petite à chaque niveau. */
export const layerBox = (level: number): StackBox => ({
  x: 0,
  y: 0,
  width: LAYER_WIDTH - (level - 1) * WIDTH_STEP,
  height: LAYER_HEIGHT - (level - 1) * HEIGHT_STEP,
  z: (level - 1) * STACK_DEPTH,
});

/** Carte `index` sur `count`, posée côte à côte sur la couche du niveau `level`. */
export const childBox = (
  level: number,
  index: number,
  count: number,
): StackBox => {
  const layer = layerBox(level);
  const width = (layer.width - (count + 1) * ROW_GAP) / count;
  return {
    x: -layer.width / 2 + ROW_GAP + width / 2 + index * (width + ROW_GAP),
    y: 0,
    width,
    height: layer.height * ROW_HEIGHT_SHARE,
    z: level * STACK_DEPTH,
  };
};

/** Propriétés CSS qui placent une plaque dans le repère centré de la pile. */
export const boxStyle = (box: StackBox) => ({
  width: box.width,
  height: box.height,
  left: box.x - box.width / 2,
  top: box.y - box.height / 2,
});

/** Largeur sous laquelle la scène est seule dans sa colonne, sous un titre et un sélecteur : la hauteur libre est alors courte. */
const NARROW_AREA_WIDTH = 900;
/** Échelle minimale de la scène dans une zone étroite : mieux vaut qu'elle déborde un peu sur les zones vides voisines que de devenir illisible. */
const NARROW_AREA_MIN_SCALE = 0.5;

/** Échelle de la scène 3D dans une zone de cette taille : elle inclut le cadre et la projection des six couches, pas seulement leur base à plat. */
export const getIntroStackScale = (width: number, height: number): number => {
  const heightScale = width < NARROW_AREA_WIDTH ? Math.max(height / 850, NARROW_AREA_MIN_SCALE) : height / 850;
  return Math.min(width / 1000, heightScale, 0.8);
};
