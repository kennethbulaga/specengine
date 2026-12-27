import { z } from "zod";

export const PartCategorySchema = z.enum([
  "cpu",
  "motherboard",
  "gpu",
  "ram",
  "storage",
  "psu",
  "case",
  "cooler",
  "monitor",
  "peripherals",
]);
export type PartCategory = z.infer<typeof PartCategorySchema>;

export const BuildScopeSchema = z.enum([
  "system_unit",
  "with_monitor",
  "full_set",
]);
export type BuildScope = z.infer<typeof BuildScopeSchema>;

export const UseCaseSchema = z.enum(["gaming", "productivity", "office"]);
export type UseCase = z.infer<typeof UseCaseSchema>;

export const PriceModeSchema = z.enum(["cash", "srp"]);
export type PriceMode = z.infer<typeof PriceModeSchema>;

export const SocketSchema = z.enum(["AM4", "AM5", "LGA1700"]);
export type Socket = z.infer<typeof SocketSchema>;

export const MemoryTypeSchema = z.enum(["DDR4", "DDR5"]);
export type MemoryType = z.infer<typeof MemoryTypeSchema>;

export const FormFactorSchema = z.enum(["ITX", "mATX", "ATX"]);
export type FormFactor = z.infer<typeof FormFactorSchema>;

export const StorageInterfaceSchema = z.enum(["nvme", "sata", "hdd"]);
export type StorageInterface = z.infer<typeof StorageInterfaceSchema>;

export const PsuQualityTierSchema = z.enum(["entry", "bronze", "gold"]);
export type PsuQualityTier = z.infer<typeof PsuQualityTierSchema>;

export const SplPsuTierSchema = z.enum(["A", "B", "C", "D"]);
export type SplPsuTier = z.infer<typeof SplPsuTierSchema>;

export const TierLevelSchema = z.union([z.literal(1), z.literal(2), z.literal(3)]);
export type TierLevel = z.infer<typeof TierLevelSchema>;

export const PartCompatSchema = z.object({
  // Layer 1: Hard incompatibilities
  socket: SocketSchema.optional(),
  memoryType: MemoryTypeSchema.optional(),
  ramSlots: z.union([z.literal(2), z.literal(4)]).optional(),
  stickCount: z.union([z.literal(1), z.literal(2)]).optional(),
  capacityGb: z.number().int().positive().optional(),
  formFactor: FormFactorSchema.optional(),
  supportedFormFactors: z.array(FormFactorSchema).min(1).optional(),
  lengthMm: z.number().int().positive().optional(),
  maxGpuLengthMm: z.number().int().positive().optional(),
  heightMm: z.number().int().positive().optional(),
  maxCoolerHeightMm: z.number().int().positive().optional(),
  tdpWatts: z.number().int().nonnegative().optional(),
  wattage: z.number().int().positive().optional(),
  requiredPcie8Pin: z.number().int().nonnegative().optional(),
  pcie8PinCount: z.number().int().nonnegative().optional(),
  includesCooler: z.boolean().optional(),
  hasIgpu: z.boolean().optional(),
  m2Slots: z.number().int().nonnegative().optional(),
  storageInterface: StorageInterfaceSchema.optional(),
  // Layer 2: Opinionated rules & trust metadata
  powerTier: TierLevelSchema.optional(),
  vrmTier: TierLevelSchema.optional(),
  gpuTier: TierLevelSchema.optional(),
  psuQualityTier: PsuQualityTierSchema.optional(),
  splPsuTier: SplPsuTierSchema.optional(),
  pcieVersion: z.union([z.literal(3), z.literal(4), z.literal(5)]).optional(),
  pcieLanes: z.union([z.literal(4), z.literal(8), z.literal(16)]).optional(),
  hasWifi: z.boolean().optional(),
  monitorTier: TierLevelSchema.optional(),
});
export type PartCompat = z.infer<typeof PartCompatSchema>;

export const CatalogPartSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    brand: z.string().min(1),
    category: PartCategorySchema,
    cashPrice: z.number().int().positive(),
    srpPrice: z.number().int().positive(),
    inStock: z.boolean(),
    specs: z.array(z.string().min(1)).min(1),
    perf: z.object({
      gaming: z.number().min(0).max(100),
      productivity: z.number().min(0).max(100),
    }),
    compat: PartCompatSchema,
  })
  .refine((p) => p.srpPrice >= p.cashPrice, {
    message: "srpPrice must be >= cashPrice",
  });
export type CatalogPart = z.infer<typeof CatalogPartSchema>;

export const CatalogSchema = z.array(CatalogPartSchema).min(1);

export const BuildPartsSchema = z.object({
  cpu: CatalogPartSchema,
  motherboard: CatalogPartSchema,
  ram: CatalogPartSchema,
  storage: CatalogPartSchema,
  psu: CatalogPartSchema,
  case: CatalogPartSchema,
  gpu: CatalogPartSchema.optional(),
  cooler: CatalogPartSchema.optional(),
  monitor: CatalogPartSchema.optional(),
  peripherals: CatalogPartSchema.optional(),
});
export type BuildParts = z.infer<typeof BuildPartsSchema>;

export const BuildStateSchema = z.object({
  parts: BuildPartsSchema,
  scope: BuildScopeSchema,
  useCase: UseCaseSchema,
  priceMode: PriceModeSchema.default("cash"),
});
export type BuildState = z.infer<typeof BuildStateSchema>;

export const BranchSchema = z.object({
  name: z.string().min(1),
  address: z.string().min(1),
  hours: z.string().min(1),
  mapsUrl: z.string().url(),
  phone: z.string().min(1),
});
export type Branch = z.infer<typeof BranchSchema>;

export const StoreConfigSchema = z.object({
  slug: z.string().min(1),
  name: z.string().min(1),
  shortName: z.string().min(1),
  tagline: z.string().min(1),
  city: z.string().min(1),
  theme: z.object({
    primaryOklch: z.string().min(1),
    primaryHex: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  }),
  channels: z.object({
    messengerPage: z.string().min(1),
    viberNumber: z.string().min(1),
    facebookUrl: z.string().url(),
  }),
  branches: z.array(BranchSchema).min(1),
  warrantyHighlights: z.array(z.string().min(1)).min(1),
  policyFooter: z.string().min(1),
});
export type StoreConfig = z.infer<typeof StoreConfigSchema>;
