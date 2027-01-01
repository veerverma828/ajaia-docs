import { NextResponse } from 'next/server';
import { AppError } from './errors';

export type Params = { params: Promise<{ id: string }> };

/** Runs a route handler and turns errors into a JSON { error } response. */
export async function handle(work: () => Promise<unknown>) {
  try {
    const result = await work();
    return result instanceof Response ? result : NextResponse.json(result ?? { ok: true });
  } catch (error) {
    if (error instanceof AppError) return NextResponse.json({ error: error.message }, { status: error.status });
    console.error(error);
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}

export async function body(request: Request): Promise<Record<string, unknown>> {
  const data = await request.json().catch(() => null);
  if (!data || typeof data !== 'object') throw new AppError(400, 'Invalid request body');
  return data as Record<string, unknown>;
}
