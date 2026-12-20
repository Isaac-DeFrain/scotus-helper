import { z } from "zod";

export const analyticsFilterSchema = z.object({
  since: z.coerce.number().int().optional(),
  until: z.coerce.number().int().optional(),
});

export const listExchangesQuerySchema = analyticsFilterSchema.extend({
  limit: z.coerce.number().int().min(1).max(200).default(50),
  offset: z.coerce.number().int().min(0).default(0),
  clientUserId: z.uuid().optional(),
});

export const exchangeDetailQuerySchema = z.object({
  clientUserId: z.uuid().optional(),
});

export const exchangeIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export function parseSearchParams(
  searchParams: URLSearchParams,
): Record<string, string> {
  const params: Record<string, string> = {};
  searchParams.forEach((value, key) => {
    params[key] = value;
  });
  return params;
}
