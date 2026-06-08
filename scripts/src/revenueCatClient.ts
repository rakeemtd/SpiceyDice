import { ReplitConnectors } from "@replit/connectors-sdk";

const connectors = new ReplitConnectors();

export async function rcGet<T>(path: string): Promise<T> {
  const raw = await connectors.proxy("revenuecat", path, { method: "GET" }) as Response;
  const text = await raw.text();
  const data = JSON.parse(text);
  if (!raw.ok) throw new Error(`GET ${path} failed: ${JSON.stringify(data)}`);
  return data as T;
}

export async function rcPost<T>(path: string, body: unknown): Promise<T> {
  const raw = await connectors.proxy("revenuecat", path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }) as Response;
  const text = await raw.text();
  const data = JSON.parse(text);
  if (!raw.ok) throw new Error(`POST ${path} failed: ${JSON.stringify(data)}`);
  return data as T;
}

export async function rcPatch<T>(path: string, body: unknown): Promise<T> {
  const raw = await connectors.proxy("revenuecat", path, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }) as Response;
  const text = await raw.text();
  const data = JSON.parse(text);
  if (!raw.ok) throw new Error(`PATCH ${path} failed: ${JSON.stringify(data)}`);
  return data as T;
}

export async function rcDelete(path: string): Promise<void> {
  const raw = await connectors.proxy("revenuecat", path, { method: "DELETE" }) as Response;
  if (!raw.ok) {
    const text = await raw.text();
    throw new Error(`DELETE ${path} failed: ${text}`);
  }
}

export async function rcPut<T>(path: string, body: unknown): Promise<T> {
  const raw = await connectors.proxy("revenuecat", path, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }) as Response;
  const text = await raw.text();
  const data = JSON.parse(text);
  if (!raw.ok) throw new Error(`PUT ${path} failed: ${JSON.stringify(data)}`);
  return data as T;
}
