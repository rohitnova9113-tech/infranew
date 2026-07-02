import { createClient } from "@supabase/supabase-js";
import fs from "fs";
import path from "path";
import crypto from "crypto";

// Support standard Node and ESM environments
const DB_FILE_PATH = path.join(process.cwd(), "server_local_db.json");

// Define types
export interface Category {
  id: string;
  name: string;
  image: string;
  created_at?: string;
}

export interface Product {
  id: string;
  category_id: string;
  name: string;
  image: string;
  brand: string;
  description: string;
  unit: string;
  price: number;
  updated_at?: string;
}

export interface Settings {
  phone: string;
  whatsapp: string;
  business_name: string;
  address: string;
  whatsapp_message: string;
}

// Default initial data for local DB
const DEFAULT_CATEGORIES: Category[] = [
  { id: "cat-cement", name: "Cement", image: "https://images.unsplash.com/photo-1589939705384-5185137a7f0f?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.0.3", created_at: new Date().toISOString() },
  { id: "cat-tmt-bars", name: "TMT Bars", image: "https://images.unsplash.com/photo-1504917595217-d4dc5ebe6122?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.0.3", created_at: new Date().toISOString() },
  { id: "cat-bricks", name: "Bricks", image: "https://images.unsplash.com/photo-1590069261209-f8e9b8642343?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.0.3", created_at: new Date().toISOString() },
  { id: "cat-sand", name: "Sand", image: "https://images.unsplash.com/photo-1601574901248-9c9ae0edecae?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.0.3", created_at: new Date().toISOString() },
  { id: "cat-aggregate", name: "Aggregate (Gitti)", image: "https://images.unsplash.com/photo-1578328819058-b69f3a3b0f6b?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.0.3", created_at: new Date().toISOString() },
  { id: "cat-steel-pipes", name: "Steel Pipes", image: "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.0.3", created_at: new Date().toISOString() },
  { id: "cat-plywood", name: "Plywood", image: "https://images.unsplash.com/photo-1533090161767-e6ffed986c88?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.0.3", created_at: new Date().toISOString() },
  { id: "cat-paints", name: "Paints", image: "https://images.unsplash.com/photo-1562259949-e8e7689d7828?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.0.3", created_at: new Date().toISOString() },
  { id: "cat-hardware", name: "Hardware", image: "https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.0.3", created_at: new Date().toISOString() },
  { id: "cat-roofing", name: "Roofing Sheets", image: "https://images.unsplash.com/photo-1631679706909-1844bbd07221?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.0.3", created_at: new Date().toISOString() },
  { id: "cat-bamboo", name: "Bamboo", image: "https://images.unsplash.com/photo-1515588940192-4f22bc48068e?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.0.3", created_at: new Date().toISOString() },
  { id: "cat-sanitary", name: "Sanitary Items", image: "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.0.3", created_at: new Date().toISOString() },
];

const DEFAULT_PRODUCTS: Product[] = [
  {
    id: "prod-1",
    category_id: "cat-cement",
    name: "UltraTech Cement Premium OPC 53 Grade",
    image: "https://images.unsplash.com/photo-1589939705384-5185137a7f0f?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.0.3",
    brand: "UltraTech",
    description: "High-grade Ordinary Portland Cement suitable for all structural concrete applications like beams, slabs, columns, and foundations.",
    unit: "Bag",
    price: 430,
    updated_at: new Date().toISOString(),
  },
  {
    id: "prod-2",
    category_id: "cat-tmt-bars",
    name: "Tata Tiscon TMT Fe 550D Reinforcement Steel Bar",
    image: "https://images.unsplash.com/photo-1504917595217-d4dc5ebe6122?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.0.3",
    brand: "Tata Tiscon",
    description: "Extremely ductile premium quality reinforcing steel bars with excellent bond strength and high earthquake resistance.",
    unit: "Ton",
    price: 68500,
    updated_at: new Date().toISOString(),
  },
  {
    id: "prod-3",
    category_id: "cat-bricks",
    name: "Red Clay Bricks (First Class quality)",
    image: "https://images.unsplash.com/photo-1590069261209-f8e9b8642343?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.0.3",
    brand: "Local Elite",
    description: "Evenly burnt, deep red colored clay bricks with sharp edges, high crushing strength, and low moisture absorption.",
    unit: "Piece",
    price: 8.5,
    updated_at: new Date().toISOString(),
  },
  {
    id: "prod-4",
    category_id: "cat-sand",
    name: "Fine River Sand (Double Washed)",
    image: "https://images.unsplash.com/photo-1601574901248-9c9ae0edecae?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.0.3",
    brand: "River Direct",
    description: "Premium washed builder sand. Ideal for bricklaying, masonry work, internal plastering, and external concrete mixtures.",
    unit: "Ton",
    price: 2400,
    updated_at: new Date().toISOString(),
  },
  {
    id: "prod-5",
    category_id: "cat-aggregate",
    name: "Crushed Black Granite Gitti (20mm)",
    image: "https://images.unsplash.com/photo-1578328819058-b69f3a3b0f6b?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.0.3",
    brand: "Deccan Stone",
    description: "Durable crushed coarse aggregate for strong concrete production, driveway packing, and foundation filling.",
    unit: "Ton",
    price: 1850,
    updated_at: new Date().toISOString(),
  },
];

const DEFAULT_SETTINGS: Settings = {
  phone: "+919113654321", // default valid format placeholder
  whatsapp: "919113654321", // default without string symbols for links
  business_name: "InfraDirect Building Materials",
  address: "Railway Station Road, Opposite Power House, Jamui, Bihar - 811307",
  whatsapp_message: "Hello InfraDirect, I am interested in this product and would like to confirm the current price.",
};

// Local storage interface representation
interface FileStore {
  categories: Category[];
  products: Product[];
  settings: Settings;
}

// In-Memory state for runtime safety if file writing fails
let inMemoryStore: FileStore = {
  categories: [...DEFAULT_CATEGORIES],
  products: [...DEFAULT_PRODUCTS],
  settings: { ...DEFAULT_SETTINGS },
};

// Helper to initialize, read and write local DB file
function readLocalDB(): FileStore {
  try {
    if (fs.existsSync(DB_FILE_PATH)) {
      const data = fs.readFileSync(DB_FILE_PATH, "utf8");
      const parsed = JSON.parse(data);
      // Validate schema format is correct
      if (parsed.categories && parsed.products && parsed.settings) {
        inMemoryStore = parsed;
        return parsed;
      }
    }
    // Write defaults if file does not exist
    writeLocalDB(inMemoryStore);
  } catch (err) {
    console.error("Failed to read local DB file. Falling back to memory storage.", err);
  }
  return inMemoryStore;
}

function writeLocalDB(store: FileStore) {
  try {
    fs.writeFileSync(DB_FILE_PATH, JSON.stringify(store, null, 2), "utf8");
    inMemoryStore = store;
  } catch (err) {
    console.error("Failed to write to local DB file.", err);
  }
}

// Lazy initializer for Supabase client
let supabaseClient: any = null;
function getSupabase() {
  if (supabaseClient) return supabaseClient;

  let url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY;

  if (url && url !== "" && key && key !== "") {
    try {
      // Robust URL parsing to clean up trailing slashes or subpaths like /rest/v1/
      url = url.trim();
      url = url.replace(/\/rest\/v1\/?$/, "");
      url = url.replace(/\/+$/, "");

      supabaseClient = createClient(url, key);
      console.log(`Supabase Client initialized successfully with URL ${url} and will be used as database.`);
      return supabaseClient;
    } catch (e) {
      console.error("Failed to initialize Supabase client. Running in local JSON mode.", e);
      return null;
    }
  }
  return null;
}

let isSeeding = false;
let hasSeeded = false;

async function seedDefaultDataToSupabase() {
  if (hasSeeded || isSeeding) return;
  const supabase = getSupabase();
  if (!supabase) return;

  try {
    isSeeding = true;
    console.log("Checking if Supabase database requires seeding...");

    // Check if categories are empty
    const { data: existingCats, error: checkCatsError } = await supabase.from("categories").select("id, name");
    if (checkCatsError) {
      console.error("Error checking categories in Supabase:", JSON.stringify(checkCatsError, null, 2));
      return;
    }

    if (existingCats && existingCats.length === 0) {
      console.log("Supabase categories table is empty. Seeding default categories...");
      const idMap: Record<string, any> = {};

      for (const defaultCat of DEFAULT_CATEGORIES) {
        // Try inserting with id first in case ID column is text
        const { data: insertedWithId, error: insertWithIdError } = await supabase
          .from("categories")
          .insert([{ id: defaultCat.id, name: defaultCat.name, image: defaultCat.image }])
          .select()
          .maybeSingle();

        if (!insertWithIdError && insertedWithId) {
          console.log(`Seeded category ${defaultCat.name} with ID ${insertedWithId.id}`);
          idMap[defaultCat.id] = insertedWithId.id;
        } else {
          // If inserting with string ID failed, insert without ID
          const { data: insertedNoId, error: insertNoIdError } = await supabase
            .from("categories")
            .insert([{ name: defaultCat.name, image: defaultCat.image }])
            .select()
            .maybeSingle();

          if (insertNoIdError) {
            console.error(`Failed to seed category ${defaultCat.name} without ID:`, insertNoIdError);
          } else if (insertedNoId) {
            console.log(`Seeded category ${defaultCat.name} with auto-generated ID ${insertedNoId.id}`);
            idMap[defaultCat.id] = insertedNoId.id;
          }
        }
      }

      // Check if products table is empty
      const { data: existingProds, error: checkProdsError } = await supabase.from("products").select("id").limit(1);
      if (!checkProdsError && existingProds && existingProds.length === 0) {
        console.log("Supabase products table is empty. Seeding default products...");
        const productsToInsert = DEFAULT_PRODUCTS.map((p) => {
          const mappedCatId = idMap[p.category_id] || p.category_id;
          return {
            category_id: mappedCatId,
            name: p.name,
            image: p.image,
            brand: p.brand,
            description: p.description,
            unit: p.unit,
            price: Number(p.price)
          };
        });

        const { error: insertProdsError } = await supabase.from("products").insert(productsToInsert);
        if (insertProdsError) {
          console.error("Failed to seed products into Supabase (bulk), trying one by one...", insertProdsError);
          for (const prodToInsert of productsToInsert) {
            const { error: singleInsertError } = await supabase.from("products").insert([prodToInsert]);
            if (singleInsertError) {
              console.error(`Failed to seed product ${prodToInsert.name} individually:`, singleInsertError);
            }
          }
        } else {
          console.log("Successfully seeded default products into Supabase!");
        }
      }
    }
    hasSeeded = true;
  } catch (err) {
    console.error("Exception during automatic Supabase seeding:", err);
  } finally {
    isSeeding = false;
  }
}

// Exposed DB Operations (seamlessly handles Supabase OR Local Fallback)
export const db = {
  // --- SETTINGS CONTROLLER ---
  async getSettings(): Promise<Settings> {
    const supabase = getSupabase();
    if (supabase) {
      try {
        const { data, error } = await supabase.from("settings").select("*").limit(1).maybeSingle();
        if (error) throw error;
        if (data) {
          return {
            phone: data.phone,
            whatsapp: data.whatsapp,
            business_name: data.business_name,
            address: data.address,
            whatsapp_message: data.whatsapp_message,
          };
        }
        // Insert defaults if settings table is empty
        const { error: insertErr } = await supabase.from("settings").insert([DEFAULT_SETTINGS]);
        if (insertErr) console.error("Error seeding default settings in Supabase:", insertErr);
        return DEFAULT_SETTINGS;
      } catch (err) {
        console.error("Supabase settings error, falling back to local DB:", err);
      }
    }
    // Local DB Fallback
    const store = readLocalDB();
    return store.settings;
  },

  async updateSettings(settings: Settings): Promise<Settings> {
    const supabase = getSupabase();
    if (supabase) {
      try {
        const { data: existing } = await supabase.from("settings").select("*").limit(1).maybeSingle();
        if (existing) {
          const { error } = await supabase
            .from("settings")
            .update({
              phone: settings.phone,
              whatsapp: settings.whatsapp,
              business_name: settings.business_name,
              address: settings.address,
              whatsapp_message: settings.whatsapp_message,
            })
            .eq("id", existing.id); // If there's an id tracking column
          if (!error) return settings;
        } else {
          // If no existing row, insert (or dynamic update)
          const { error } = await supabase.from("settings").insert([settings]);
          if (!error) return settings;
        }
      } catch (err) {
        console.error("Supabase settings update error, updating local database instead:", err);
      }
    }
    const store = readLocalDB();
    store.settings = settings;
    writeLocalDB(store);
    return settings;
  },

  // --- CATEGORIES CONTROLLER ---
  async getCategories(): Promise<Category[]> {
    const supabase = getSupabase();
    if (supabase) {
      try {
        await seedDefaultDataToSupabase();
        const { data, error } = await supabase.from("categories").select("*").order("name", { ascending: true });
        if (!error && data) return data;
        console.error("Supabase Categories fetch failed, using local fallback:", JSON.stringify(error, null, 2));
      } catch (err) {
        console.error("Supabase connection error for categories, using local fallback:", err);
      }
    }
    const store = readLocalDB();
    return store.categories;
  },

  async createCategory(name: string, image: string): Promise<Category> {
    const newCategory: Category = {
      id: crypto.randomUUID(),
      name,
      image: image || "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.0.3",
      created_at: new Date().toISOString(),
    };

    const supabase = getSupabase();
    if (supabase) {
      try {
        let insertedData = null;
        let lastError = null;

        // Try inserting with generated string id first
        const { data: withIdData, error: withIdError } = await supabase
          .from("categories")
          .insert([{ id: newCategory.id, name: newCategory.name, image: newCategory.image }])
          .select()
          .maybeSingle();

        if (!withIdError && withIdData) {
          insertedData = withIdData;
        } else {
          lastError = withIdError;
          // Try inserting without specifying the id (for auto-incrementing/auto-generated integer/uuid columns)
          const { data: noIdData, error: noIdError } = await supabase
            .from("categories")
            .insert([{ name: newCategory.name, image: newCategory.image }])
            .select()
            .maybeSingle();

          if (!noIdError && noIdData) {
            insertedData = noIdData;
          } else {
            lastError = noIdError || lastError;
          }
        }

        if (insertedData) {
          console.log("Successfully created category in Supabase:", insertedData);
          return insertedData;
        }
        console.error("Supabase category insert failed with both attempts. Last error:", lastError);
        throw new Error(`Supabase error: ${lastError ? lastError.message : "Failed to create category. Please ensure RLS is disabled or an insert policy is created."}`);
      } catch (err: any) {
        console.error("Supabase category insert error:", err);
        throw err;
      }
    }

    const store = readLocalDB();
    store.categories.push(newCategory);
    writeLocalDB(store);
    return newCategory;
  },

  async updateCategory(id: string, name: string, image: string): Promise<Category | null> {
    const supabase = getSupabase();
    if (supabase) {
      try {
        let queryId: any = id;
        if (typeof id === "string" && /^\d+$/.test(id)) {
          queryId = parseInt(id, 10);
        }

        let { data, error } = await supabase
          .from("categories")
          .update({ name, image })
          .eq("id", queryId)
          .select()
          .maybeSingle();

        if (error && typeof queryId === "number") {
          // Fallback to original string id if parse was too aggressive or database actually expects text
          const fallback = await supabase
            .from("categories")
            .update({ name, image })
            .eq("id", id)
            .select()
            .maybeSingle();
          if (!fallback.error && fallback.data) {
            data = fallback.data;
            error = null;
          }
        }

        if (!error && data) return data;

        // In some setups, id might be different, let's try other fallback by name
        const { data: dataByName, error: errorByName } = await supabase
          .from("categories")
          .update({ image })
          .eq("name", name)
          .select()
          .maybeSingle();
        if (!errorByName && dataByName) return dataByName;
        
        const finalError = error || errorByName;
        console.error("Supabase category update failed:", finalError);
        throw new Error(`Supabase error: ${finalError ? finalError.message : "Category not found or RLS policy block."}`);
      } catch (err: any) {
        console.error("Supabase category update error:", err);
        throw err;
      }
    }

    const store = readLocalDB();
    const index = store.categories.findIndex((c) => c.id === id);
    if (index !== -1) {
      store.categories[index] = {
        ...store.categories[index],
        name,
        image: image || store.categories[index].image,
      };
      writeLocalDB(store);
      return store.categories[index];
    }
    return null;
  },

  async deleteCategory(id: string): Promise<boolean> {
    const supabase = getSupabase();
    if (supabase) {
      try {
        let queryId: any = id;
        if (typeof id === "string" && /^\d+$/.test(id)) {
          queryId = parseInt(id, 10);
        }

        // Cascade delete products in Supabase first to prevent foreign key constraint violations
        await supabase.from("products").delete().eq("category_id", queryId);
        if (typeof queryId === "number") {
          await supabase.from("products").delete().eq("category_id", id);
        }

        let { error } = await supabase.from("categories").delete().eq("id", queryId);
        if (error && typeof queryId === "number") {
          // Fallback with string id
          const fallback = await supabase.from("categories").delete().eq("id", id);
          error = fallback.error;
        }

        if (!error) return true;
        console.error("Supabase category delete failed:", error);
        throw new Error(`Supabase error: ${error.message}`);
      } catch (err: any) {
        console.error("Supabase category delete error:", err);
        throw err;
      }
    }

    const store = readLocalDB();
    const initialLength = store.categories.length;
    store.categories = store.categories.filter((c) => c.id !== id);
    // Also cascade delete products in that category in local store
    store.products = store.products.filter((p) => p.category_id !== id);
    writeLocalDB(store);
    return store.categories.length < initialLength;
  },

  // --- PRODUCTS CONTROLLER ---
  async getProducts(): Promise<Product[]> {
    const supabase = getSupabase();
    if (supabase) {
      try {
        await seedDefaultDataToSupabase();
        const { data, error } = await supabase.from("products").select("*").order("updated_at", { ascending: false });
        if (!error && data) return data;
        console.error("Supabase Products fetch failed, using local fallback:", error);
      } catch (err) {
        console.error("Supabase connection error for products, using local fallback:", err);
      }
    }
    const store = readLocalDB();
    return store.products;
  },

  async createProduct(productData: Omit<Product, "id" | "updated_at">): Promise<Product> {
    const newProduct: Product = {
      id: crypto.randomUUID(),
      ...productData,
      updated_at: new Date().toISOString(),
    };

    const supabase = getSupabase();
    if (supabase) {
      try {
        let insertedData = null;
        let lastError = null;

        // Clean up category_id for integer mapping check
        let catId: any = productData.category_id;
        if (typeof catId === "string" && /^\d+$/.test(catId)) {
          catId = parseInt(catId, 10);
        }

        const payload = {
          category_id: catId,
          name: productData.name,
          image: productData.image,
          brand: productData.brand,
          description: productData.description,
          unit: productData.unit,
          price: Number(productData.price),
        };

        // Try inserting with generated string id first
        const { data: withIdData, error: withIdError } = await supabase
          .from("products")
          .insert([{ id: newProduct.id, ...payload }])
          .select()
          .maybeSingle();

        if (!withIdError && withIdData) {
          insertedData = withIdData;
        } else {
          lastError = withIdError;
          // Try inserting without specifying the id
          const { data: noIdData, error: noIdError } = await supabase
            .from("products")
            .insert([payload])
            .select()
            .maybeSingle();

          if (!noIdError && noIdData) {
            insertedData = noIdData;
          } else {
            lastError = noIdError || lastError;
            // Maybe category_id is still mismatching, try fallback with original category_id string
            if (catId !== productData.category_id) {
              const { data: fallbackData, error: fallbackError } = await supabase
                .from("products")
                .insert([{ ...payload, category_id: productData.category_id }])
                .select()
                .maybeSingle();
              if (!fallbackError && fallbackData) {
                insertedData = fallbackData;
              } else {
                lastError = fallbackError || lastError;
              }
            }
          }
        }

        if (insertedData) {
          console.log("Successfully created product in Supabase:", insertedData);
          return insertedData;
        }
        console.error("Supabase product insert failed with all attempts. Last error:", lastError);
        throw new Error(`Supabase error: ${lastError ? lastError.message : "Failed to create product. Check your table schema, RLS policies, or category ID mapping."}`);
      } catch (err: any) {
        console.error("Supabase product insert error:", err);
        throw err;
      }
    }

    const store = readLocalDB();
    store.products.push(newProduct);
    writeLocalDB(store);
    return newProduct;
  },

  async updateProduct(id: string, productData: Partial<Omit<Product, "id">>): Promise<Product | null> {
    const supabase = getSupabase();
    if (supabase) {
      try {
        let queryId: any = id;
        if (typeof id === "string" && /^\d+$/.test(id)) {
          queryId = parseInt(id, 10);
        }

        // Clean up category_id for integer mapping check
        let catId: any = productData.category_id;
        if (catId !== undefined && typeof catId === "string" && /^\d+$/.test(catId)) {
          catId = parseInt(catId, 10);
        }

        const payload: any = {
          ...productData,
          price: productData.price !== undefined ? Number(productData.price) : undefined,
          updated_at: new Date().toISOString(),
        };
        if (catId !== undefined) {
          payload.category_id = catId;
        }

        let { data, error } = await supabase
          .from("products")
          .update(payload)
          .eq("id", queryId)
          .select()
          .maybeSingle();

        if (error && typeof queryId === "number") {
          // Fallback with string id
          const fallback = await supabase
            .from("products")
            .update({
              ...payload,
              category_id: productData.category_id // fallback to string category_id
            })
            .eq("id", id)
            .select()
            .maybeSingle();
          if (!fallback.error && fallback.data) {
            data = fallback.data;
            error = null;
          }
        }

        if (!error && data) return data;
        console.error("Supabase product update failed:", error);
        throw new Error(`Supabase error: ${error ? error.message : "Product not found or RLS policy block."}`);
      } catch (err: any) {
        console.error("Supabase product update error:", err);
        throw err;
      }
    }

    const store = readLocalDB();
    const index = store.products.findIndex((p) => p.id === id);
    if (index !== -1) {
      store.products[index] = {
        ...store.products[index],
        ...productData,
        price: productData.price !== undefined ? Number(productData.price) : store.products[index].price,
        updated_at: new Date().toISOString(),
      };
      writeLocalDB(store);
      return store.products[index];
    }
    return null;
  },

  async deleteProduct(id: string): Promise<boolean> {
    const supabase = getSupabase();
    if (supabase) {
      try {
        let queryId: any = id;
        if (typeof id === "string" && /^\d+$/.test(id)) {
          queryId = parseInt(id, 10);
        }

        let { error } = await supabase.from("products").delete().eq("id", queryId);
        if (error && typeof queryId === "number") {
          // Fallback with string id
          const fallback = await supabase.from("products").delete().eq("id", id);
          error = fallback.error;
        }

        if (!error) return true;
        console.error("Supabase product delete failed:", error);
        throw new Error(`Supabase error: ${error.message}`);
      } catch (err: any) {
        console.error("Supabase product delete error:", err);
        throw err;
      }
    }

    const store = readLocalDB();
    const initialLength = store.products.length;
    store.products = store.products.filter((p) => p.id !== id);
    writeLocalDB(store);
    return store.products.length < initialLength;
  },

  // Helper check to return what DB mode the system is actively in
  isSupabaseConfigured(): boolean {
    return !!process.env.SUPABASE_URL && !!process.env.SUPABASE_ANON_KEY;
  },
};
