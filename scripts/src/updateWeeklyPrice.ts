import { rcGet, rcPost } from "./revenueCatClient.js";

const PROJECT_NAME = "Truth or Dare Dice";

type ListResponse<T> = { items: T[] };
type Project = { id: string; name: string };
type App = { id: string; name: string; type: string };
type Product = { id: string; store_identifier: string; app_id: string };
type Price = { id: string; currency: string; amount_micros: number };

async function updateWeeklyPrice() {
  const projects = await rcGet<ListResponse<Project>>("/v2/projects?limit=20");
  const project = projects.items.find((p) => p.name === PROJECT_NAME);
  if (!project) throw new Error("Project not found");
  const pid = project.id;
  console.log("Project:", pid);

  const appsRes = await rcGet<ListResponse<App>>(`/v2/projects/${pid}/apps?limit=20`);
  const testStoreApp = appsRes.items.find((a) => a.type === "test_store");
  if (!testStoreApp) throw new Error("No test store app found");
  console.log("Test store app:", testStoreApp.id);

  const productsRes = await rcGet<ListResponse<Product>>(`/v2/projects/${pid}/products?limit=100`);
  const weeklyProduct = productsRes.items.find(
    (p) => p.store_identifier === "tod_weekly" && p.app_id === testStoreApp.id
  );
  if (!weeklyProduct) throw new Error("Weekly test store product not found");
  console.log("Weekly product:", weeklyProduct.id);

  // Fetch existing prices
  const pricesRes = await rcGet<ListResponse<Price>>(
    `/v2/projects/${pid}/products/${weeklyProduct.id}/test_store_prices`
  );
  console.log("Existing prices:", JSON.stringify(pricesRes.items));

  // Delete existing prices by setting empty, then re-add with new price
  // RevenueCat test store price update: use POST with the new price (upsert)
  const result = await rcPost(
    `/v2/projects/${pid}/products/${weeklyProduct.id}/test_store_prices`,
    {
      prices: [{ amount_micros: 4990000, currency: "EUR" }],
    }
  );
  console.log("Updated weekly price to €4.99:", JSON.stringify(result));
}

updateWeeklyPrice().catch(console.error);
