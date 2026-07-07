import express from "express";
import crypto from "crypto";
import { db } from "./db.js";

const app = express();

// Body parsing
app.use(express.json({ limit: "10mb" })); // Extra limit to support base64 uploading of product/category images

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin123";

// Helper function to generate stateless session token
function generateToken(): string {
  // Payload: expires at 7 days from now
  const expiresAt = Date.now() + 7 * 24 * 60 * 60 * 1000;
  const payload = expiresAt.toString();
  // Sign payload using HMAC and ADMIN_PASSWORD as secret
  const hmac = crypto.createHmac("sha256", ADMIN_PASSWORD);
  hmac.update(payload);
  const signature = hmac.digest("hex");
  return `${payload}.${signature}`;
}

// Helper function to verify stateless session token
function verifyToken(token: string | null | undefined): boolean {
  if (!token) return false;
  try {
    const parts = token.split(".");
    if (parts.length !== 2) return false;
    const [payload, signature] = parts;
    const hmac = crypto.createHmac("sha256", ADMIN_PASSWORD);
    hmac.update(payload);
    const expectedSignature = hmac.digest("hex");
    if (signature !== expectedSignature) return false;
    const expiresAt = parseInt(payload, 10);
    return expiresAt > Date.now();
  } catch (e) {
    return false;
  }
}

// Helper middleware to verify admin sessions
function requireAdmin(req: express.Request, res: express.Response, next: express.NextFunction) {
  const token = (req.headers["x-admin-token"] as string) || req.headers["authorization"]?.slice(7);
  if (!token || !verifyToken(token)) {
    res.status(401).json({ success: false, error: "Unauthorized. Admin session required." });
    return;
  }
  next();
}

// --- ADMIN AUTH ENDPOINT ---
app.post("/api/admin/login", (req, res) => {
  const { password } = req.body;
  if (!password) {
    res.status(400).json({ success: false, error: "Password is required" });
    return;
  }

  if (password === ADMIN_PASSWORD) {
    const token = generateToken();
    res.json({ success: true, token });
  } else {
    res.status(401).json({ success: false, error: "Invalid password. Default is admin123." });
  }
});

// Verify login session status
app.get("/api/admin/verify", (req, res) => {
  const token = (req.headers["x-admin-token"] as string) || req.headers["authorization"]?.slice(7);
  if (token && verifyToken(token)) {
    res.json({ authenticated: true });
  } else {
    res.json({ authenticated: false });
  }
});

// Logout endpoint
app.post("/api/admin/logout", (req, res) => {
  res.json({ success: true });
});

// --- SETTINGS ENDPOINTS ---
app.get("/api/settings", async (req, res) => {
  try {
    const settings = await db.getSettings();
    res.json({ success: true, data: settings, is_supabase: db.isSupabaseConfigured() });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.put("/api/settings", requireAdmin, async (req, res) => {
  try {
    const updated = await db.updateSettings(req.body);
    res.json({ success: true, data: updated });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// --- CATEGORIES ENDPOINTS ---
app.get("/api/categories", async (req, res) => {
  try {
    const categories = await db.getCategories();
    res.json({ success: true, data: categories });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post("/api/categories", requireAdmin, async (req, res) => {
  const { name, image } = req.body;
  if (!name) {
    res.status(400).json({ success: false, error: "Category name is required" });
    return;
  }
  try {
    const category = await db.createCategory(name, image);
    res.json({ success: true, data: category });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.put("/api/categories/:id", requireAdmin, async (req, res) => {
  const { id } = req.params;
  const { name, image } = req.body;
  if (!name) {
    res.status(400).json({ success: false, error: "Category name is required" });
    return;
  }
  try {
    const updated = await db.updateCategory(id, name, image);
    if (updated) {
      res.json({ success: true, data: updated });
    } else {
      res.status(404).json({ success: false, error: "Category not found" });
    }
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.delete("/api/categories/:id", requireAdmin, async (req, res) => {
  const { id } = req.params;
  try {
    const result = await db.deleteCategory(id);
    if (result) {
      res.json({ success: true, message: "Category deleted successfully" });
    } else {
      res.status(404).json({ success: false, error: "Category not found" });
    }
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// --- PRODUCTS ENDPOINTS ---
app.get("/api/products", async (req, res) => {
  try {
    const products = await db.getProducts();
    res.json({ success: true, data: products });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post("/api/products", requireAdmin, async (req, res) => {
  const { category_id, name, image, brand, description, unit, price } = req.body;
  if (!name || !category_id || !unit || price === undefined) {
    res.status(400).json({ success: false, error: "Missing required fields: name, category_id, unit, price" });
    return;
  }
  try {
    const product = await db.createProduct({ category_id, name, image, brand, description, unit, price });
    res.json({ success: true, data: product });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.put("/api/products/:id", requireAdmin, async (req, res) => {
  const { id } = req.params;
  try {
    const updated = await db.updateProduct(id, req.body);
    if (updated) {
      res.json({ success: true, data: updated });
    } else {
      res.status(404).json({ success: false, error: "Product not found" });
    }
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.delete("/api/products/:id", requireAdmin, async (req, res) => {
  const { id } = req.params;
  try {
    const result = await db.deleteProduct(id);
    if (result) {
      res.json({ success: true, message: "Product deleted successfully" });
    } else {
      res.status(404).json({ success: false, error: "Product not found" });
    }
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// --- DYNAMIC SITEMAP FOR SEO ---
app.get("/google:verificationCode.html", (req, res) => {
  const { verificationCode } = req.params;
  res.send(`google-site-verification: google${verificationCode}.html`);
});

app.get("/sitemap.xml", async (req, res) => {
  const host = req.get("host") || "infradirect.example.com";
  const protocol = req.secure || req.headers["x-forwarded-proto"] === "https" ? "https" : "http";
  const siteUrl = `${protocol}://${host}`;

  try {
    const categories = await db.getCategories();

    let sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n`;
    sitemap += `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`;

    // Add homepage
    sitemap += `  <url>\n    <loc>${siteUrl}/</loc>\n    <changefreq>daily</changefreq>\n    <priority>1.0</priority>\n  </url>\n`;

    // Inline slugify helper
    const slugify = (text: string) => {
      return text
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");
    };

    const targetCities = [
      "jamui",
      "lakhisarai",
      "munger",
      "nawada",
      "gidhaur",
      "sono",
      "patna",
      "gaya",
      "bhagalpur",
      "muzaffarpur"
    ];

    // Add dynamic SEO category + city URLs for index mapping
    for (const cat of categories) {
      const catSlug = slugify(cat.name);
      for (const city of targetCities) {
        sitemap += `  <url>\n    <loc>${siteUrl}/${catSlug}/${city}</loc>\n    <changefreq>daily</changefreq>\n    <priority>0.9</priority>\n  </url>\n`;
      }
    }

    sitemap += `</urlset>`;

    res.header("Content-Type", "application/xml");
    res.send(sitemap);
  } catch (e: any) {
    res.status(500).send("Error generating sitemap: " + e.message);
  }
});

export default app;
