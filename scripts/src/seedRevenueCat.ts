import { rcGet, rcPost, rcPatch } from "./revenueCatClient.js";

const PROJECT_NAME = "Truth or Dare Dice";

const APP_STORE_APP_NAME = "Truth or Dare Dice iOS";
const APP_STORE_BUNDLE_ID = "com.truthordaredice.ios";
const PLAY_STORE_APP_NAME = "Truth or Dare Dice Android";
const PLAY_STORE_PACKAGE_NAME = "com.truthordaredice.android";

const ENTITLEMENT_IDENTIFIER = "premium";
const ENTITLEMENT_DISPLAY_NAME = "Premium Access";

const OFFERING_IDENTIFIER = "default";
const OFFERING_DISPLAY_NAME = "Default Offering";

const TIERS = [
  {
    label: "Weekly",
    productIdentifier: "tod_weekly",
    playStoreIdentifier: "tod_weekly:weekly",
    displayName: "Weekly Premium",
    title: "Weekly Premium",
    duration: "P1W",
    packageIdentifier: "$rc_weekly",
    packageDisplayName: "Weekly",
    priceMicros: 990000,
    currency: "EUR",
  },
  {
    label: "Monthly",
    productIdentifier: "tod_monthly",
    playStoreIdentifier: "tod_monthly:monthly",
    displayName: "Monthly Premium",
    title: "Monthly Premium",
    duration: "P1M",
    packageIdentifier: "$rc_monthly",
    packageDisplayName: "Monthly",
    priceMicros: 4990000,
    currency: "EUR",
  },
  {
    label: "Annual",
    productIdentifier: "tod_annual",
    playStoreIdentifier: "tod_annual:annual",
    displayName: "Annual Premium",
    title: "Annual Premium",
    duration: "P1Y",
    packageIdentifier: "$rc_annual",
    packageDisplayName: "Annual",
    priceMicros: 9990000,
  },
];

type ListResponse<T> = { items: T[] };
type Project = { id: string; name: string };
type App = { id: string; name: string; type: string };
type Product = { id: string; store_identifier: string; app_id: string };
type Entitlement = { id: string; lookup_key: string };
type Offering = { id: string; lookup_key: string; is_current: boolean };
type Package = { id: string; lookup_key: string };
type ApiKey = { key: string };

async function seedRevenueCat() {
  // --- Project ---
  const projects = await rcGet<ListResponse<Project>>("/v2/projects?limit=20");
  let project = projects.items.find((p) => p.name === PROJECT_NAME);
  if (project) {
    console.log("Project already exists:", project.id);
  } else {
    project = await rcPost<Project>("/v2/projects", { name: PROJECT_NAME });
    console.log("Created project:", project.id);
  }
  const pid = project.id;

  // --- Apps ---
  const appsRes = await rcGet<ListResponse<App>>(`/v2/projects/${pid}/apps?limit=20`);
  const apps = appsRes.items;

  const testStoreApp = apps.find((a) => a.type === "test_store");
  if (!testStoreApp) throw new Error("No test store app found");
  console.log("Test store app:", testStoreApp.id);

  let appStoreApp = apps.find((a) => a.type === "app_store");
  if (!appStoreApp) {
    appStoreApp = await rcPost<App>(`/v2/projects/${pid}/apps`, {
      name: APP_STORE_APP_NAME,
      type: "app_store",
      app_store: { bundle_id: APP_STORE_BUNDLE_ID },
    });
    console.log("Created App Store app:", appStoreApp.id);
  } else {
    console.log("App Store app:", appStoreApp.id);
  }

  let playStoreApp = apps.find((a) => a.type === "play_store");
  if (!playStoreApp) {
    playStoreApp = await rcPost<App>(`/v2/projects/${pid}/apps`, {
      name: PLAY_STORE_APP_NAME,
      type: "play_store",
      play_store: { package_name: PLAY_STORE_PACKAGE_NAME },
    });
    console.log("Created Play Store app:", playStoreApp.id);
  } else {
    console.log("Play Store app:", playStoreApp.id);
  }

  // --- Products ---
  const productsRes = await rcGet<ListResponse<Product>>(`/v2/projects/${pid}/products?limit=100`);
  const existingProducts = productsRes.items;

  const ensureProduct = async (
    appId: string,
    label: string,
    storeIdentifier: string,
    displayName: string,
    title: string,
    duration: string,
    isTestStore: boolean,
  ): Promise<Product> => {
    const existing = existingProducts.find(
      (p) => p.store_identifier === storeIdentifier && p.app_id === appId,
    );
    if (existing) {
      console.log(`${label} product already exists:`, existing.id);
      return existing;
    }
    const body: Record<string, unknown> = {
      store_identifier: storeIdentifier,
      app_id: appId,
      type: "subscription",
      display_name: displayName,
    };
    if (isTestStore) {
      body.subscription = { duration };
      body.title = title;
    }
    const created = await rcPost<Product>(`/v2/projects/${pid}/products`, body);
    console.log(`Created ${label} product:`, created.id);
    return created;
  };

  const tierProducts: { testStore: Product; appStore: Product; playStore: Product }[] = [];

  for (const tier of TIERS) {
    const testProduct = await ensureProduct(testStoreApp.id, `${tier.label} (Test)`, tier.productIdentifier, tier.displayName, tier.title, tier.duration, true);
    const appProduct = await ensureProduct(appStoreApp.id, `${tier.label} (AppStore)`, tier.productIdentifier, tier.displayName, tier.title, tier.duration, false);
    const playProduct = await ensureProduct(playStoreApp.id, `${tier.label} (PlayStore)`, tier.playStoreIdentifier, tier.displayName, tier.title, tier.duration, false);

    // Add test store price
    try {
      await rcPost(`/v2/projects/${pid}/products/${testProduct.id}/test_store_prices`, {
        prices: [{ amount_micros: tier.priceMicros, currency: "USD" }],
      });
      console.log(`Added ${tier.label} test store price: $${tier.priceMicros / 1_000_000}`);
    } catch (e: any) {
      if (e.message?.includes("resource_already_exists")) {
        console.log(`${tier.label} test store prices already exist`);
      } else {
        console.warn(`Warning adding ${tier.label} prices:`, e.message);
      }
    }

    tierProducts.push({ testStore: testProduct, appStore: appProduct, playStore: playProduct });
  }

  // --- Entitlement ---
  const entitlementsRes = await rcGet<ListResponse<Entitlement>>(`/v2/projects/${pid}/entitlements?limit=20`);
  let entitlement = entitlementsRes.items.find((e) => e.lookup_key === ENTITLEMENT_IDENTIFIER);
  if (entitlement) {
    console.log("Entitlement already exists:", entitlement.id);
  } else {
    entitlement = await rcPost<Entitlement>(`/v2/projects/${pid}/entitlements`, {
      lookup_key: ENTITLEMENT_IDENTIFIER,
      display_name: ENTITLEMENT_DISPLAY_NAME,
    });
    console.log("Created entitlement:", entitlement.id);
  }

  // Attach all products to entitlement
  const allProductIds = tierProducts.flatMap((t) => [t.testStore.id, t.appStore.id, t.playStore.id]);
  try {
    await rcPost(`/v2/projects/${pid}/entitlements/${entitlement.id}/actions/attach_products`, {
      product_ids: allProductIds,
    });
    console.log("Attached all products to entitlement");
  } catch (e: any) {
    console.log("Entitlement attach note:", e.message?.slice(0, 100));
  }

  // --- Offering ---
  const offeringsRes = await rcGet<ListResponse<Offering>>(`/v2/projects/${pid}/offerings?limit=20`);
  let offering = offeringsRes.items.find((o) => o.lookup_key === OFFERING_IDENTIFIER);
  if (offering) {
    console.log("Offering already exists:", offering.id);
  } else {
    offering = await rcPost<Offering>(`/v2/projects/${pid}/offerings`, {
      lookup_key: OFFERING_IDENTIFIER,
      display_name: OFFERING_DISPLAY_NAME,
    });
    console.log("Created offering:", offering.id);
  }

  if (!offering.is_current) {
    await rcPatch(`/v2/projects/${pid}/offerings/${offering.id}`, { is_current: true });
    console.log("Set offering as current");
  }

  // --- Packages ---
  const packagesRes = await rcGet<ListResponse<Package>>(`/v2/projects/${pid}/offerings/${offering.id}/packages?limit=20`);
  const existingPackages = packagesRes.items;

  for (let i = 0; i < TIERS.length; i++) {
    const tier = TIERS[i];
    const products = tierProducts[i];

    let pkg = existingPackages.find((p) => p.lookup_key === tier.packageIdentifier);
    if (pkg) {
      console.log(`${tier.label} package already exists:`, pkg.id);
    } else {
      pkg = await rcPost<Package>(`/v2/projects/${pid}/offerings/${offering.id}/packages`, {
        lookup_key: tier.packageIdentifier,
        display_name: tier.packageDisplayName,
      });
      console.log(`Created ${tier.label} package:`, pkg.id);
    }

    try {
      await rcPost(`/v2/projects/${pid}/packages/${pkg.id}/actions/attach_products`, {
        products: [
          { product_id: products.testStore.id, eligibility_criteria: "all" },
          { product_id: products.appStore.id, eligibility_criteria: "all" },
          { product_id: products.playStore.id, eligibility_criteria: "all" },
        ],
      });
      console.log(`Attached products to ${tier.label} package`);
    } catch (e: any) {
      console.log(`Package attach note (${tier.label}):`, e.message?.slice(0, 100));
    }
  }

  // --- API Keys ---
  const getKey = async (appId: string): Promise<string> => {
    const res = await rcGet<ListResponse<ApiKey>>(`/v2/projects/${pid}/apps/${appId}/public_api_keys`);
    return res.items.map((k) => k.key).join(", ") || "N/A";
  };

  const testKey = await getKey(testStoreApp.id);
  const iosKey = await getKey(appStoreApp.id);
  const androidKey = await getKey(playStoreApp.id);

  console.log("\n====================");
  console.log("RevenueCat setup complete!");
  console.log("REVENUECAT_PROJECT_ID=" + pid);
  console.log("REVENUECAT_TEST_STORE_APP_ID=" + testStoreApp.id);
  console.log("REVENUECAT_APPLE_APP_STORE_APP_ID=" + appStoreApp.id);
  console.log("REVENUECAT_GOOGLE_PLAY_STORE_APP_ID=" + playStoreApp.id);
  console.log("EXPO_PUBLIC_REVENUECAT_TEST_API_KEY=" + testKey);
  console.log("EXPO_PUBLIC_REVENUECAT_IOS_API_KEY=" + iosKey);
  console.log("EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY=" + androidKey);
  console.log("====================\n");
}

seedRevenueCat().catch(console.error);
