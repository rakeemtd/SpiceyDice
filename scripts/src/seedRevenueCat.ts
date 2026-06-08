import { getUncachableRevenueCatClient } from "./revenueCatClient";

import {
  listProjects,
  createProject,
  listApps,
  createApp,
  listAppPublicApiKeys,
  listProducts,
  createProduct,
  listEntitlements,
  createEntitlement,
  attachProductsToEntitlement,
  listOfferings,
  createOffering,
  updateOffering,
  listPackages,
  createPackages,
  attachProductsToPackage,
  type App,
  type Product,
  type Project,
  type Entitlement,
  type Offering,
  type Package,
  type CreateProductData,
} from "@replit/revenuecat-sdk";

const PROJECT_NAME = "Truth or Dare Dice";

const APP_STORE_APP_NAME = "Truth or Dare Dice iOS";
const APP_STORE_BUNDLE_ID = "com.truthordaredice.ios";
const PLAY_STORE_APP_NAME = "Truth or Dare Dice Android";
const PLAY_STORE_PACKAGE_NAME = "com.truthordaredice.android";

const ENTITLEMENT_IDENTIFIER = "premium";
const ENTITLEMENT_DISPLAY_NAME = "Premium Access";

const OFFERING_IDENTIFIER = "default";
const OFFERING_DISPLAY_NAME = "Default Offering";

// 3 pricing tiers
const TIERS = [
  {
    label: "Weekly",
    productIdentifier: "tod_weekly",
    playStoreIdentifier: "tod_weekly:weekly",
    displayName: "Weekly Premium",
    title: "Weekly Premium",
    duration: "P1W" as const,
    packageIdentifier: "$rc_weekly",
    packageDisplayName: "Weekly",
    priceMicros: 990000,   // $0.99/week
  },
  {
    label: "Monthly",
    productIdentifier: "tod_monthly",
    playStoreIdentifier: "tod_monthly:monthly",
    displayName: "Monthly Premium",
    title: "Monthly Premium",
    duration: "P1M" as const,
    packageIdentifier: "$rc_monthly",
    packageDisplayName: "Monthly",
    priceMicros: 2990000,  // $2.99/month
  },
  {
    label: "Annual",
    productIdentifier: "tod_annual",
    playStoreIdentifier: "tod_annual:annual",
    displayName: "Annual Premium",
    title: "Annual Premium",
    duration: "P1Y" as const,
    packageIdentifier: "$rc_annual",
    packageDisplayName: "Annual",
    priceMicros: 9990000,  // $9.99/year
  },
];

type TestStorePricesResponse = {
  object: string;
  prices: { amount_micros: number; currency: string }[];
};

async function seedRevenueCat() {
  const client = await getUncachableRevenueCatClient();

  // --- Project ---
  let project: Project;
  const { data: existingProjects, error: listProjectsError } = await listProjects({
    client,
    query: { limit: 20 },
  });
  if (listProjectsError) throw new Error("Failed to list projects");

  const existingProject = existingProjects.items?.find((p) => p.name === PROJECT_NAME);
  if (existingProject) {
    console.log("Project already exists:", existingProject.id);
    project = existingProject;
  } else {
    const { data: newProject, error } = await createProject({ client, body: { name: PROJECT_NAME } });
    if (error) throw new Error("Failed to create project");
    console.log("Created project:", newProject.id);
    project = newProject;
  }

  // --- Apps ---
  const { data: apps, error: listAppsError } = await listApps({
    client,
    path: { project_id: project.id },
    query: { limit: 20 },
  });
  if (listAppsError || !apps || apps.items.length === 0) throw new Error("No apps found");

  let testStoreApp: App | undefined = apps.items.find((a) => a.type === "test_store");
  let appStoreApp: App | undefined = apps.items.find((a) => a.type === "app_store");
  let playStoreApp: App | undefined = apps.items.find((a) => a.type === "play_store");

  if (!testStoreApp) throw new Error("No test store app found");
  console.log("Test store app:", testStoreApp.id);

  if (!appStoreApp) {
    const { data: newApp, error } = await createApp({
      client,
      path: { project_id: project.id },
      body: { name: APP_STORE_APP_NAME, type: "app_store", app_store: { bundle_id: APP_STORE_BUNDLE_ID } },
    });
    if (error) throw new Error("Failed to create App Store app");
    appStoreApp = newApp;
    console.log("Created App Store app:", appStoreApp.id);
  } else {
    console.log("App Store app:", appStoreApp.id);
  }

  if (!playStoreApp) {
    const { data: newApp, error } = await createApp({
      client,
      path: { project_id: project.id },
      body: { name: PLAY_STORE_APP_NAME, type: "play_store", play_store: { package_name: PLAY_STORE_PACKAGE_NAME } },
    });
    if (error) throw new Error("Failed to create Play Store app");
    playStoreApp = newApp;
    console.log("Created Play Store app:", playStoreApp.id);
  } else {
    console.log("Play Store app:", playStoreApp.id);
  }

  // --- Products (3 tiers × 3 stores = 9 products) ---
  const { data: existingProducts, error: listProductsError } = await listProducts({
    client,
    path: { project_id: project.id },
    query: { limit: 100 },
  });
  if (listProductsError) throw new Error("Failed to list products");

  const ensureProduct = async (
    targetApp: App,
    label: string,
    storeIdentifier: string,
    displayName: string,
    title: string,
    duration: "P1W" | "P1M" | "P1Y",
    isTestStore: boolean,
  ): Promise<Product> => {
    const existing = existingProducts.items?.find(
      (p) => p.store_identifier === storeIdentifier && p.app_id === targetApp.id,
    );
    if (existing) {
      console.log(`${label} product already exists:`, existing.id);
      return existing;
    }
    const body: CreateProductData["body"] = {
      store_identifier: storeIdentifier,
      app_id: targetApp.id,
      type: "subscription",
      display_name: displayName,
    };
    if (isTestStore) {
      body.subscription = { duration };
      body.title = title;
    }
    const { data: created, error } = await createProduct({ client, path: { project_id: project.id }, body });
    if (error) throw new Error(`Failed to create ${label} product: ${JSON.stringify(error)}`);
    console.log(`Created ${label} product:`, created.id);
    return created;
  };

  const tierProducts: { testStore: Product; appStore: Product; playStore: Product }[] = [];

  for (const tier of TIERS) {
    const testProduct = await ensureProduct(testStoreApp!, tier.label + " (Test)", tier.productIdentifier, tier.displayName, tier.title, tier.duration, true);
    const appProduct = await ensureProduct(appStoreApp!, tier.label + " (AppStore)", tier.productIdentifier, tier.displayName, tier.title, tier.duration, false);
    const playProduct = await ensureProduct(playStoreApp!, tier.label + " (PlayStore)", tier.playStoreIdentifier, tier.displayName, tier.title, tier.duration, false);

    // Add test store prices
    const { error: priceError } = await client.post<TestStorePricesResponse>({
      url: "/projects/{project_id}/products/{product_id}/test_store_prices",
      path: { project_id: project.id, product_id: testProduct.id },
      body: { prices: [{ amount_micros: tier.priceMicros, currency: "USD" }] },
    });
    if (priceError) {
      if (priceError && typeof priceError === "object" && "type" in priceError && (priceError as any)["type"] === "resource_already_exists") {
        console.log(`${tier.label} test store prices already exist`);
      } else {
        throw new Error(`Failed to add test store prices for ${tier.label}`);
      }
    } else {
      console.log(`Added ${tier.label} test store price: $${tier.priceMicros / 1_000_000}`);
    }

    tierProducts.push({ testStore: testProduct, appStore: appProduct, playStore: playProduct });
  }

  // --- Entitlement ---
  let entitlement: Entitlement;
  const { data: existingEntitlements, error: listEntitlementsError } = await listEntitlements({
    client,
    path: { project_id: project.id },
    query: { limit: 20 },
  });
  if (listEntitlementsError) throw new Error("Failed to list entitlements");

  const existingEntitlement = existingEntitlements.items?.find((e) => e.lookup_key === ENTITLEMENT_IDENTIFIER);
  if (existingEntitlement) {
    console.log("Entitlement already exists:", existingEntitlement.id);
    entitlement = existingEntitlement;
  } else {
    const { data: newEntitlement, error } = await createEntitlement({
      client,
      path: { project_id: project.id },
      body: { lookup_key: ENTITLEMENT_IDENTIFIER, display_name: ENTITLEMENT_DISPLAY_NAME },
    });
    if (error) throw new Error("Failed to create entitlement");
    console.log("Created entitlement:", newEntitlement.id);
    entitlement = newEntitlement;
  }

  // Attach all 9 products to entitlement
  const allProductIds = tierProducts.flatMap((t) => [t.testStore.id, t.appStore.id, t.playStore.id]);
  const { error: attachEntitlementError } = await attachProductsToEntitlement({
    client,
    path: { project_id: project.id, entitlement_id: entitlement.id },
    body: { product_ids: allProductIds },
  });
  if (attachEntitlementError && (attachEntitlementError as any).type !== "unprocessable_entity_error") {
    throw new Error("Failed to attach products to entitlement");
  }
  console.log("Attached all products to entitlement");

  // --- Offering ---
  let offering: Offering;
  const { data: existingOfferings, error: listOfferingsError } = await listOfferings({
    client,
    path: { project_id: project.id },
    query: { limit: 20 },
  });
  if (listOfferingsError) throw new Error("Failed to list offerings");

  const existingOffering = existingOfferings.items?.find((o) => o.lookup_key === OFFERING_IDENTIFIER);
  if (existingOffering) {
    console.log("Offering already exists:", existingOffering.id);
    offering = existingOffering;
  } else {
    const { data: newOffering, error } = await createOffering({
      client,
      path: { project_id: project.id },
      body: { lookup_key: OFFERING_IDENTIFIER, display_name: OFFERING_DISPLAY_NAME },
    });
    if (error) throw new Error("Failed to create offering");
    console.log("Created offering:", newOffering.id);
    offering = newOffering;
  }

  if (!offering.is_current) {
    const { error } = await updateOffering({
      client,
      path: { project_id: project.id, offering_id: offering.id },
      body: { is_current: true },
    });
    if (error) throw new Error("Failed to set offering as current");
    console.log("Set offering as current");
  }

  // --- Packages (3 tiers) ---
  const { data: existingPackages, error: listPackagesError } = await listPackages({
    client,
    path: { project_id: project.id, offering_id: offering.id },
    query: { limit: 20 },
  });
  if (listPackagesError) throw new Error("Failed to list packages");

  for (let i = 0; i < TIERS.length; i++) {
    const tier = TIERS[i];
    const products = tierProducts[i];

    let pkg: Package;
    const existingPkg = existingPackages.items?.find((p) => p.lookup_key === tier.packageIdentifier);
    if (existingPkg) {
      console.log(`${tier.label} package already exists:`, existingPkg.id);
      pkg = existingPkg;
    } else {
      const { data: newPkg, error } = await createPackages({
        client,
        path: { project_id: project.id, offering_id: offering.id },
        body: { lookup_key: tier.packageIdentifier, display_name: tier.packageDisplayName },
      });
      if (error) throw new Error(`Failed to create ${tier.label} package`);
      console.log(`Created ${tier.label} package:`, newPkg.id);
      pkg = newPkg;
    }

    const { error: attachPkgError } = await attachProductsToPackage({
      client,
      path: { project_id: project.id, package_id: pkg.id },
      body: {
        products: [
          { product_id: products.testStore.id, eligibility_criteria: "all" },
          { product_id: products.appStore.id, eligibility_criteria: "all" },
          { product_id: products.playStore.id, eligibility_criteria: "all" },
        ],
      },
    });
    if (attachPkgError && !((attachPkgError as any).message ?? "").includes("Cannot attach product")) {
      throw new Error(`Failed to attach products to ${tier.label} package`);
    }
    console.log(`Attached products to ${tier.label} package`);
  }

  // --- Print API Keys ---
  const getKeys = async (app: App) => {
    const { data, error } = await listAppPublicApiKeys({ client, path: { project_id: project.id, app_id: app.id } });
    if (error) throw new Error(`Failed to get API keys for ${app.name}`);
    return data?.items.map((k) => k.key).join(", ") ?? "N/A";
  };

  const testKey = await getKeys(testStoreApp!);
  const iosKey = await getKeys(appStoreApp!);
  const androidKey = await getKeys(playStoreApp!);

  console.log("\n====================");
  console.log("RevenueCat setup complete!");
  console.log("REVENUECAT_PROJECT_ID=" + project.id);
  console.log("REVENUECAT_TEST_STORE_APP_ID=" + testStoreApp!.id);
  console.log("REVENUECAT_APPLE_APP_STORE_APP_ID=" + appStoreApp!.id);
  console.log("REVENUECAT_GOOGLE_PLAY_STORE_APP_ID=" + playStoreApp!.id);
  console.log("EXPO_PUBLIC_REVENUECAT_TEST_API_KEY=" + testKey);
  console.log("EXPO_PUBLIC_REVENUECAT_IOS_API_KEY=" + iosKey);
  console.log("EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY=" + androidKey);
  console.log("====================\n");
}

seedRevenueCat().catch(console.error);
