import { z } from "zod";
import type { NeonHttpDatabase } from "drizzle-orm/neon-http";
import type * as schema from "./schema.js";

export { z };
export type Ctx = {
  db: () => NeonHttpDatabase<typeof schema>;
  blobs: { put(key: string, bytes: Uint8Array, options: { contentType: string }): Promise<void>; getUrl(key: string): Promise<string>; delete(key: string): Promise<void> };
  inference: { complete(prompt: string, options: { system: string; schema: unknown; timeout_secs: number }): Promise<string> };
  invalidateQueries(): void;
};
export function defineAction<
  TRequest extends z.ZodType,
  TResponse extends z.ZodType,
  THandler extends (ctx: Ctx, args: z.infer<TRequest>) => any,
>(action: {
  description: string;
  request: TRequest;
  response: TResponse;
  handler: THandler;
}) {
  return action;
}
export type ActionsModule = Record<string, { handler: (ctx: Ctx, args: any) => any }>;
