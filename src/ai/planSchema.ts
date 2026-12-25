import { z } from 'zod';
import { RATIO_KEYS } from '../domain/defaults';
import { SHAPE_KINDS, TEXT_ALIGNS, normalizeHexColor } from '../domain/schema';

const FontWeightSchema = z.union([
  z.literal(400),
  z.literal(500),
  z.literal(600),
  z.literal(700),
  z.literal(800),
  z.literal(900),
]);

/**
 * AI plan contracts.
 *
 * The model returns one of two strict JSON shapes:
 *   1) AiGenerationPlan — a design direction plus 1~3 complete draft designs
 *   2) AiEditPlan       — a conversational edit: a minimal patch (operations)
 *                          or, only when the user explicitly asks to start
 *                          over, a new set of drafts.
 *
 * Everything here is data only: no HTML/CSS/JS/URLs, geometry is clamped and
 * converted in `plan.ts` before any layer reaches the document schema.
 */

const LooseColorSchema = z
  .string()
  .regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, 'color must be #RGB or #RRGGBB')
  .transform((value) => normalizeHexColor(value) as string);

const LooseFillSchema = z.union([LooseColorSchema, z.literal('transparent')]);

const DraftBase = {
  name: z.string().max(60).optional(),
  x: z.number().finite().min(-100000).max(100000),
  y: z.number().finite().min(-100000).max(100000),
  width: z.number().finite().min(1).max(100000),
  height: z.number().finite().min(1).max(100000),
  rotation: z.number().finite().min(-360).max(360).optional(),
  opacity: z.number().finite().min(0).max(1).optional(),
};

export const AiTextLayerSchema = z
  .object({
    ...DraftBase,
    type: z.literal('text'),
    text: z.string().min(1).max(600),
    fontSize: z.number().finite().min(6).max(400),
    fontWeight: z.union([z.literal(400), z.literal(500), z.literal(600), z.literal(700), z.literal(800), z.literal(900)]).optional(),
    color: LooseColorSchema.optional(),
    fontFamily: z.string().max(40).optional(),
    textAlign: z.enum(TEXT_ALIGNS).optional(),
    lineHeight: z.number().finite().min(0.8).max(2.5).optional(),
    letterSpacing: z.number().finite().min(0).max(20).optional(),
  })
  .strict();

export const AiShapeLayerSchema = z
  .object({
    ...DraftBase,
    type: z.literal('shape'),
    shape: z.enum(SHAPE_KINDS),
    fill: LooseFillSchema.optional(),
    stroke: LooseFillSchema.optional(),
    strokeWidth: z.number().finite().min(0).max(40).optional(),
    cornerRadius: z.number().finite().min(0).max(400).optional(),
  })
  .strict();

export const AiImageLayerSchema = z
  .object({
    ...DraftBase,
    type: z.literal('image'),
    /** 'generate' = AI draws a new image for this layer; 'reference' = reuse the attached reference photo. */
    source: z.enum(['generate', 'reference']).optional(),
    /** Required when source is 'generate' (default). Visual description only — no text inside the image. */
    prompt: z.string().max(600).optional(),
    style: z.enum(['photo', 'illustration', 'graphic', 'texture', 'background']).optional(),
  })
  .strict()
  .superRefine((layer, ctx) => {
    const source = layer.source ?? 'generate';
    if (source === 'generate' && (!layer.prompt || layer.prompt.trim().length < 2)) {
      ctx.addIssue({
        code: 'custom',
        message: 'generated image layer needs a prompt',
        path: ['prompt'],
      });
    }
  });

export const AiLayerSchema = z.discriminatedUnion('type', [
  AiTextLayerSchema,
  AiShapeLayerSchema,
  AiImageLayerSchema,
]);

export const AiDraftSchema = z
  .object({
    label: z.string().min(1).max(40).optional(),
    background: LooseColorSchema.optional(),
    layers: z.array(AiLayerSchema).min(1).max(40),
  })
  .strict();

export const AiGenerationPlanSchema = z
  .object({
    direction: z.string().min(1).max(500),
    drafts: z.array(AiDraftSchema).min(1).max(3),
  })
  .strict();

/** Patchable layer fields for `update_layer` (no type/id/assetId — assets cannot be swapped in via a patch). */
export const AiLayerPatchSchema = z
  .object({
    name: z.string().max(80).optional(),
    text: z.string().max(600).optional(),
    fontFamily: z.string().max(40).optional(),
    fontSize: z.number().finite().min(4).max(400).optional(),
    fontWeight: FontWeightSchema.optional(),
    color: LooseColorSchema.optional(),
    textAlign: z.enum(TEXT_ALIGNS).optional(),
    lineHeight: z.number().finite().min(0.7).max(3).optional(),
    letterSpacing: z.number().finite().min(0).max(40).optional(),
    shape: z.enum(SHAPE_KINDS).optional(),
    fill: LooseFillSchema.optional(),
    stroke: LooseFillSchema.optional(),
    strokeWidth: z.number().finite().min(0).max(80).optional(),
    cornerRadius: z.number().finite().min(0).max(1000).optional(),
    x: z.number().finite().min(-20000).max(20000).optional(),
    y: z.number().finite().min(-20000).max(20000).optional(),
    width: z.number().finite().min(1).max(20000).optional(),
    height: z.number().finite().min(1).max(20000).optional(),
    rotation: z.number().finite().min(-360).max(360).optional(),
    opacity: z.number().finite().min(0).max(1).optional(),
    visible: z.boolean().optional(),
    crop: z
      .object({
        x: z.number().min(0).max(1),
        y: z.number().min(0).max(1),
        w: z.number().min(0.02).max(1),
        h: z.number().min(0.02).max(1),
      })
      .strict()
      .optional(),
  })
  .strict();

const layerId = z.string().regex(/^[A-Za-z0-9_-]{1,64}$/, 'layer id');

export const UpdateLayerOpSchema = z
  .object({
    op: z.literal('update_layer'),
    id: layerId,
    patch: AiLayerPatchSchema,
  })
  .strict();

export const AddLayerOpSchema = z
  .object({
    op: z.literal('add_layer'),
    layer: AiLayerSchema,
    index: z.number().int().min(0).max(200).optional(),
  })
  .strict();

export const RemoveLayerOpSchema = z
  .object({
    op: z.literal('remove_layer'),
    id: layerId,
  })
  .strict();

export const SetBackgroundOpSchema = z
  .object({
    op: z.literal('set_background'),
    background: LooseColorSchema,
  })
  .strict();

export const SetArtboardOpSchema = z
  .object({
    op: z.literal('set_artboard'),
    ratio: z.enum(RATIO_KEYS).optional(),
    width: z.number().int().min(16).max(6000).optional(),
    height: z.number().int().min(16).max(6000).optional(),
  })
  .strict()
  .refine((op) => op.ratio !== undefined || (op.width !== undefined && op.height !== undefined), {
    message: 'set_artboard needs a ratio or both width and height',
  });

export const RegenerateImageOpSchema = z
  .object({
    op: z.literal('regenerate_image'),
    id: layerId,
    prompt: z.string().min(2).max(600),
  })
  .strict();

export const UseReferenceImageOpSchema = z
  .object({
    op: z.literal('use_reference_image'),
    id: layerId,
  })
  .strict();

export const AiOperationSchema = z.discriminatedUnion('op', [
  UpdateLayerOpSchema,
  AddLayerOpSchema,
  RemoveLayerOpSchema,
  SetBackgroundOpSchema,
  SetArtboardOpSchema,
  RegenerateImageOpSchema,
  UseReferenceImageOpSchema,
]);

export const AiEditPlanSchema = z
  .object({
    direction: z.string().min(1).max(500),
    scope: z.enum(['patch', 'full']),
    operations: z.array(AiOperationSchema).max(80).optional(),
    drafts: z.array(AiDraftSchema).min(1).max(3).optional(),
  })
  .strict()
  .superRefine((plan, ctx) => {
    if (plan.scope === 'full' && (!plan.drafts || plan.drafts.length === 0)) {
      ctx.addIssue({ code: 'custom', message: 'full scope needs drafts', path: ['drafts'] });
    }
  });

export type AiTextLayer = z.infer<typeof AiTextLayerSchema>;
export type AiShapeLayer = z.infer<typeof AiShapeLayerSchema>;
export type AiImageLayer = z.infer<typeof AiImageLayerSchema>;
export type AiLayer = z.infer<typeof AiLayerSchema>;
export type AiDraft = z.infer<typeof AiDraftSchema>;
export type AiGenerationPlan = z.infer<typeof AiGenerationPlanSchema>;
export type AiLayerPatch = z.infer<typeof AiLayerPatchSchema>;
export type AiOperation = z.infer<typeof AiOperationSchema>;
export type AiEditPlan = z.infer<typeof AiEditPlanSchema>;
