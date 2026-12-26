import { z } from "zod";
import type { BetterSQLite3Database } from "drizzle-orm/better-sqlite3";

export { z };
export type Ctx = {
  db: <T extends Record<string, unknown> = Record<string, never>>() => BetterSQLite3Database<T>;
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
