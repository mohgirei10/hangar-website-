import type { Product } from "@/lib/products";

export type InspectionAngle = "front" | "side" | "back";

export interface HangarEngineCallbacks {
  onActiveChange: (index: number, product: Product) => void;
  onSelectProduct: (product: Product | null) => void;
  onHoverInteractive: (isInteractive: boolean) => void;
  onReady: () => void;
  onContextLost: () => void;
}

export interface QualityProfile {
  isLowPower: boolean;
  maxPixelRatio: number;
  shadowMapSize: number;
  curveSegments: number;
}
