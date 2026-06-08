import { rcGet, rcPost, rcDelete, rcPatch } from "./revenueCatClient.js";

const PROJECT_NAME = "Truth or Dare Dice";
const ENTITLEMENT_IDENTIFIER = "premium";
const OFFERING_IDENTIFIER = "default";

type ListResponse<T> = { items: T[] };
type Project = { id: string; name: string };
type App = { id: string; name: string; type: string };
type Product = { id: string; store_identifier: string; app_id: string };
type Entitlement = { id: string; lookup_key: string };
type Offering = { id: string; lookup_key: string };
type Package = { id: string; lookup_key: string };

async function updateWeeklyPrice() {
  const projects = await rcGet<ListResponse<Project>>("/v2/projects?limit=20");
  const project = projects.items.find((p) => p.name === PROJECT_NAME);
  if (!project) throw new Error("Project not found");
  const pid = project.id;

  const appsRes = await rcGet<ListResponse<App>>(`/v2/projects/${pid}/apps?limit=20`);
  const testStoreApp = appsRes.items.find((a) => a.type === "test_store");
  if (!testStoreApp) throw new Error("No test store app found");

  const productsRes = await rcGet<ListResponse<Product>>(`/v2/projects/${pid}/products?limit=100`);
  const weeklyProduct = productsRes.items.find(
    (p) => p.store_identifier === "tod_weekly" && p.app_id === testStoreApp.id
  );
  if (!weeklyProduct) throw new Error("Weekly test store product not found");
  console.log("Found weekly product:", weeklyProduct.id);

  // Delete old weekly test store product
  await rcDelete(`/v2/projects/${pid}/products/${weeklyProduct.id}`);
  console.log("Deleted old weekly product");

  // Recreate it with EUR €0.99
  const newWeekly = await rcPost<Product>(`/v2/projects/${pid}/products`, {
    store_identifier: "tod_weekly",
    app_id: testStoreApp.id,
    type: "subscription",
    display_name: "Weekly Premium",
    title: "Weekly Premium",
    subscription: { duration: "P1W" },
  });
  console.log("Recreated weekly product:", newWeekly.id);

  await rcPost(
    `/v2/projects/${pid}/products/${newWeekly.id}/test_store_prices`,
    { prices: [{ amount_micros: 990000, currency: "EUR" }] }
  );
  console.log("Set weekly price → €0.99");

  // Reattach to entitlement
  const entitlementsRes = await rcGet<ListResponse<Entitlement>>(`/v2/projects/${pid}/entitlements?limit=20`);
  const entitlement = entitlementsRes.items.find((e) => e.lookup_key === ENTITLEMENT_IDENTIFIER);
  if (!entitlement) throw new Error("Entitlement not found");

  await rcPost(`/v2/projects/${pid}/entitlements/${entitlement.id}/actions/attach_products`, {
    product_ids: [newWeekly.id],
  });
  console.log("Reattached to entitlement");

  // Reattach to package
  const offeringsRes = await rcGet<ListResponse<Offering>>(`/v2/projects/${pid}/offerings?limit=20`);
  const offering = offeringsRes.items.find((o) => o.lookup_key === OFFERING_IDENTIFIER);
  if (!offering) throw new Error("Offering not found");

  const packagesRes = await rcGet<ListResponse<Package>>(
    `/v2/projects/${pid}/offerings/${offering.id}/packages?limit=20`
  );
  const weeklyPkg = packagesRes.items.find((p) => p.lookup_key === "$rc_weekly");
  if (!weeklyPkg) throw new Error("Weekly package not found");

  await rcPost(`/v2/projects/${pid}/packages/${weeklyPkg.id}/actions/attach_products`, {
    products: [{ product_id: newWeekly.id, eligibility_criteria: "all" }],
  });
  console.log("Reattached to weekly package");

  console.log("\nDone! Weekly is now €0.99, Monthly is €4.99");
}

updateWeeklyPrice().catch(console.error);
