import { z } from 'zod';

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export interface PaginationParams {
  page: number;
  limit: number;
}

export function parsePagination(query: unknown): PaginationParams {
  return paginationSchema.parse(query ?? {});
}

export function paginate<T>(items: T[], total: number, page: number, limit: number) {
  return {
    data: items,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export function prismaPagination(page: number, limit: number) {
  return { skip: (page - 1) * limit, take: limit };
}
