import React, { useState, useEffect, useRef } from "react";
import { 
  motion, 
  AnimatePresence 
} from "motion/react";
import { 
  Phone, 
  MessageSquare, 
  Search, 
  MapPin, 
  Clock, 
  Lock, 
  LogOut, 
  Plus, 
  Edit, 
  Trash2, 
  X, 
  Upload, 
  Check, 
  Building2, 
  Layers, 
  ShoppingBag, 
  Settings, 
  Database, 
  HelpCircle,
  Copy,
  ArrowRight,
  RefreshCw,
  ExternalLink
} from "lucide-react";
import { Category, Product, Settings as ContactSettings } from "./types.js";
import CategoryPage from "./components/CategoryPage.js";

const getSlug = (text: string) => {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
};

export default function App() {
  // Page states: 'home' | 'admin' | 'category'
  const [currentPage, setCurrentPage] = useState<"home" | "admin" | "category">("home");
  const [activeSeoCategory, setActiveSeoCategory] = useState<Category | null>(null);
  const [activeSeoCity, setActiveSeoCity] = useState<string>("jamui");
  
  // App-wide collections
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [settings, setSettings] = useState<ContactSettings>({
    phone: "+919113708924",
    whatsapp: "919113708924",
    business_name: "InfraDirect Building Materials",
    address: "mahisouri chwok jamui near v mart bamboo shop",
    whatsapp_message: "Hello InfraDirect, I am interested in this product.",
  });
  const [isSupabase, setIsSupabase] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);

  // Home filter states
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("all");
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  // Admin authentication states
  const [adminToken, setAdminToken] = useState<string | null>(localStorage.getItem("infradirect_admin_token"));
  const [adminPassword, setAdminPassword] = useState<string>("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(false);

  // Admin panel editing states
  const [adminTab, setAdminTab] = useState<"categories" | "products" | "settings" | "docs">("products");
  
  // Form states - category
  const [catFormOpen, setCatFormOpen] = useState<boolean>(false);
  const [catEditingId, setCatEditingId] = useState<string | null>(null);
  const [catFormName, setCatFormName] = useState<string>("");
  const [catFormImage, setCatFormImage] = useState<string>("");
  const [catImagePreview, setCatImagePreview] = useState<string>("");

  // Form states - product
  const [prodFormOpen, setProdFormOpen] = useState<boolean>(false);
  const [prodEditingId, setProdEditingId] = useState<string | null>(null);
  const [prodFormCategoryId, setProdFormCategoryId] = useState<string>("");
  const [prodFormName, setProdFormName] = useState<string>("");
  const [prodFormImage, setProdFormImage] = useState<string>("");
  const [prodFormBrand, setProdFormBrand] = useState<string>("");
  const [prodFormDescription, setProdFormDescription] = useState<string>("");
  const [prodFormUnit, setProdFormUnit] = useState<string>("Bag");
  const [prodFormPrice, setProdFormPrice] = useState<number | "">("");
  const [prodImagePreview, setProdImagePreview] = useState<string>("");

  // Form states - settings
  const [setFormPhone, setSetFormPhone] = useState<string>("");
  const [setFormWhatsapp, setSetFormWhatsapp] = useState<string>("");
  const [setFormBusinessName, setSetFormBusinessName] = useState<string>("");
  const [setFormAddress, setSetFormAddress] = useState<string>("");
  const [setFormWhatsappMessage, setSetFormWhatsappMessage] = useState<string>("");
  const [settingsSuccess, setSettingsSuccess] = useState<boolean>(false);

  // Dynamic notification
  const [alertMessage, setAlertMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Refs for smooth navigation/auto-scroll
  const priceSectionRef = useRef<HTMLDivElement>(null);

  // Parse URL pathname to determine route state
  const parseUrlRoute = (allCategories: Category[]) => {
    const pathname = window.location.pathname;
    
    if (pathname === "/admin") {
      setCurrentPage("admin");
      return;
    }

    const segments = pathname.split("/").filter(Boolean);
    if (segments.length === 0) {
      setCurrentPage("home");
      return;
    }

    // Attempt to match category and city
    let categorySlug: string | null = null;
    let citySlug: string | null = null;

    const seg1 = segments[0];
    const seg2 = segments[1];

    const cat1 = allCategories.find((c) => getSlug(c.name) === seg1);
    const cat2 = seg2 ? allCategories.find((c) => getSlug(c.name) === seg2) : null;

    if (cat1) {
      categorySlug = seg1;
      citySlug = seg2 || "jamui";
    } else if (cat2) {
      categorySlug = seg2;
      citySlug = seg1;
    } else {
      // Fallback: assume first is category, second is city
      categorySlug = seg1;
      citySlug = seg2 || "jamui";
    }

    // Locate category object
    const matchedCategory = allCategories.find(
      (c) => getSlug(c.name) === categorySlug
    );

    if (matchedCategory) {
      setActiveSeoCategory(matchedCategory);
      setActiveSeoCity(citySlug);
      setCurrentPage("category");
    } else {
      // If we couldn't match a real category, default to home
      setCurrentPage("home");
    }
  };

  const handleNavigateHome = () => {
    window.history.pushState({}, "", "/");
    setCurrentPage("home");
  };

  const handleNavigateCategory = (categoryName: string, city: string) => {
    const foundCat = categories.find((c) => c.name === categoryName);
    if (foundCat) {
      const catSlug = getSlug(categoryName);
      const citySlug = getSlug(city);
      window.history.pushState({}, "", `/${catSlug}/${citySlug}`);
      setActiveSeoCategory(foundCat);
      setActiveSeoCity(citySlug);
      setCurrentPage("category");
    }
  };

  // Popstate navigation hook
  useEffect(() => {
    const handlePopState = () => {
      if (categories.length > 0) {
        parseUrlRoute(categories);
      }
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [categories]);

  // Initial Data Load
  useEffect(() => {
    fetchInitialData();
  }, []);

  // Verify Admin Session on mount or when page/token changes
  useEffect(() => {
    const checkSession = async () => {
      if (adminToken) {
        try {
          const res = await fetch("/api/admin/verify", {
            headers: { "x-admin-token": adminToken },
          });
          const data = await res.json();
          if (!data.authenticated) {
            console.log("Admin session expired or invalid. Logging out...");
            localStorage.removeItem("infradirect_admin_token");
            setAdminToken(null);
            showAlert("error", "Your administrator session has expired. Please log in again.");
          }
        } catch (err) {
          console.error("Failed to verify admin session on backend", err);
        }
      }
    };
    checkSession();
  }, [currentPage, adminToken]);

  const fetchInitialData = async () => {
    setLoading(true);
    try {
      const [catRes, prodRes, setRes] = await Promise.all([
        fetch("/api/categories"),
        fetch("/api/products"),
        fetch("/api/settings"),
      ]);

      const catData = await catRes.json();
      const prodData = await prodRes.json();
      const setData = await setRes.json();

      let loadedCats: Category[] = [];
      if (catData.success) {
        setCategories(catData.data);
        loadedCats = catData.data;
      }
      if (prodData.success) setProducts(prodData.data);
      if (setData.success) {
        setSettings(setData.data);
        setIsSupabase(setData.is_supabase);
        // Initialize settings forms
        setSetFormPhone(setData.data.phone);
        setSetFormWhatsapp(setData.data.whatsapp);
        setSetFormBusinessName(setData.data.business_name);
        setSetFormAddress(setData.data.address);
        setSetFormWhatsappMessage(setData.data.whatsapp_message);
      }
      
      // Parse route after categories are loaded
      parseUrlRoute(loadedCats);
    } catch (err) {
      console.error("Error fetching initial data", err);
      showAlert("error", "Failed to connect to backend server. Make sure server is running.");
    } finally {
      setLoading(false);
    }
  };

  const showAlert = (type: "success" | "error", text: string) => {
    setAlertMessage({ type, text });
    setTimeout(() => {
      setAlertMessage(null);
    }, 4000);
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError(null);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: adminPassword }),
      });
      const data = await res.json();
      if (data.success) {
        localStorage.setItem("infradirect_admin_token", data.token);
        setAdminToken(data.token);
        setAdminPassword("");
        showAlert("success", "Logged in successfully as Administrator.");
      } else {
        setAuthError(data.error || "Incorrect admin password.");
      }
    } catch (err) {
      setAuthError("Failed to authenticate. Server may be down.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleAdminLogout = async () => {
    try {
      await fetch("/api/admin/logout", { method: "POST" });
    } catch (e) {}
    localStorage.removeItem("infradirect_admin_token");
    setAdminToken(null);
    showAlert("success", "Logged out. You are now browsing as guest.");
  };

  // Base64 file reader helper
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, target: "cat" | "prod") => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      showAlert("error", "Image file must be less than 2MB.");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      if (target === "cat") {
        setCatFormImage(base64String);
        setCatImagePreview(base64String);
      } else {
        setProdFormImage(base64String);
        setProdImagePreview(base64String);
      }
    };
    reader.readAsDataURL(file);
  };

  // Category Actions
  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catFormName.trim()) return;

    try {
      const isEdit = !!catEditingId;
      const url = isEdit ? `/api/categories/${catEditingId}` : "/api/categories";
      const method = isEdit ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          "x-admin-token": adminToken || "",
        },
        body: JSON.stringify({ name: catFormName, image: catFormImage }),
      });

      if (response.status === 401) {
        localStorage.removeItem("infradirect_admin_token");
        setAdminToken(null);
        showAlert("error", "Your session has expired. Please sign in again.");
        return;
      }

      const data = await response.json();
      if (data.success) {
        showAlert("success", `Category ${isEdit ? "updated" : "created"} successfully!`);
        setCatFormOpen(false);
        setCatEditingId(null);
        setCatFormName("");
        setCatFormImage("");
        setCatImagePreview("");
        // Reload all
        fetchInitialData();
      } else {
        showAlert("error", data.error || "Failed to save category");
      }
    } catch (err) {
      showAlert("error", "Failed to communicate with database.");
    }
  };

  const handleEditCategory = (cat: Category) => {
    setCatEditingId(cat.id);
    setCatFormName(cat.name);
    setCatFormImage(cat.image);
    setCatImagePreview(cat.image);
    setCatFormOpen(true);
  };

  const handleDeleteCategory = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete Category "${name}"? This will delete all products belonging to it!`)) {
      return;
    }

    try {
      const res = await fetch(`/api/categories/${id}`, {
        method: "DELETE",
        headers: { "x-admin-token": adminToken || "" },
      });

      if (res.status === 401) {
        localStorage.removeItem("infradirect_admin_token");
        setAdminToken(null);
        showAlert("error", "Your session has expired. Please sign in again.");
        return;
      }

      const data = await res.json();
      if (data.success) {
        showAlert("success", "Category and its products deleted successfully.");
        fetchInitialData();
      } else {
        showAlert("error", data.error || "Failed to delete category");
      }
    } catch (e) {
      showAlert("error", "Error requesting category deletion.");
    }
  };

  // Product Actions
  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prodFormName.trim() || !prodFormCategoryId || !prodFormUnit || prodFormPrice === "") {
      showAlert("error", "Please fill in all mandatory fields: name, category, unit, price.");
      return;
    }

    try {
      const isEdit = !!prodEditingId;
      const url = isEdit ? `/api/products/${prodEditingId}` : "/api/products";
      const method = isEdit ? "PUT" : "POST";

      const payload = {
        category_id: prodFormCategoryId,
        name: prodFormName,
        image: prodFormImage,
        brand: prodFormBrand || "Generic",
        description: prodFormDescription || "No product description provided.",
        unit: prodFormUnit,
        price: Number(prodFormPrice),
      };

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          "x-admin-token": adminToken || "",
        },
        body: JSON.stringify(payload),
      });

      if (response.status === 401) {
        localStorage.removeItem("infradirect_admin_token");
        setAdminToken(null);
        showAlert("error", "Your session has expired. Please sign in again.");
        return;
      }

      const data = await response.json();
      if (data.success) {
        showAlert("success", `Product ${isEdit ? "updated" : "added"} successfully!`);
        setProdFormOpen(false);
        setProdEditingId(null);
        setProdFormCategoryId("");
        setProdFormName("");
        setProdFormImage("");
        setProdFormBrand("");
        setProdFormDescription("");
        setProdFormPrice("");
        setProdImagePreview("");
        fetchInitialData();
      } else {
        showAlert("error", data.error || "Failed to save product");
      }
    } catch (err) {
      showAlert("error", "Connection error trying to save product.");
    }
  };

  const handleEditProduct = (prod: Product) => {
    setProdEditingId(prod.id);
    setProdFormCategoryId(prod.category_id);
    setProdFormName(prod.name);
    setProdFormImage(prod.image);
    setProdFormBrand(prod.brand);
    setProdFormDescription(prod.description);
    setProdFormUnit(prod.unit);
    setProdFormPrice(prod.price);
    setProdImagePreview(prod.image);
    setProdFormOpen(true);
  };

  const handleDeleteProduct = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete Product "${name}"?`)) {
      return;
    }

    try {
      const res = await fetch(`/api/products/${id}`, {
        method: "DELETE",
        headers: { "x-admin-token": adminToken || "" },
      });

      if (res.status === 401) {
        localStorage.removeItem("infradirect_admin_token");
        setAdminToken(null);
        showAlert("error", "Your session has expired. Please sign in again.");
        return;
      }

      const data = await res.json();
      if (data.success) {
        showAlert("success", "Product removed successfully.");
        fetchInitialData();
      } else {
        showAlert("error", data.error || "Failed to delete product");
      }
    } catch (e) {
      showAlert("error", "Error processing product deletion request.");
    }
  };

  // Contacts Settings Actions
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!setFormPhone.trim() || !setFormWhatsapp.trim() || !setFormBusinessName.trim() || !setFormAddress.trim()) {
      showAlert("error", "All fields in settings are required.");
      return;
    }

    try {
      const response = await fetch("/api/settings", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "x-admin-token": adminToken || "",
        },
        body: JSON.stringify({
          phone: setFormPhone,
          whatsapp: setFormWhatsapp.replace(/[^0-9]/g, ""), // Sanitize to purely numbers
          business_name: setFormBusinessName,
          address: setFormAddress,
          whatsapp_message: setFormWhatsappMessage,
        }),
      });

      if (response.status === 401) {
        localStorage.removeItem("infradirect_admin_token");
        setAdminToken(null);
        showAlert("error", "Your session has expired. Please sign in again.");
        return;
      }

      const data = await response.json();
      if (data.success) {
        setSettings(data.data);
        setSettingsSuccess(true);
        showAlert("success", "Contact settings updated successfully!");
        setTimeout(() => setSettingsSuccess(false), 3000);
      } else {
        showAlert("error", data.error || "Failed to update settings");
      }
    } catch (err) {
      showAlert("error", "Error saving system settings.");
    }
  };

  // Helpers for direct customer communication URLs
  const getCallUrl = () => {
    return `tel:${settings.phone}`;
  };

  const getWhatsAppProductUrl = (prod: Product) => {
    const cleanNum = settings.whatsapp.replace(/[^0-9]/g, "");
    
    // Construct rich message to provide exact product insights
    const extraInfo = `\n\n*Interested Product Details:*` +
                     `\n• *Product:* ${prod.name}` +
                     `\n• *Brand:* ${prod.brand}` +
                     `\n• *Price:* ₹${prod.price} per ${prod.unit}`;
                     
    const fullText = settings.whatsapp_message + extraInfo;
    return `https://wa.me/${cleanNum}?text=${encodeURIComponent(fullText)}`;
  };

  const getGeneralWhatsAppUrl = () => {
    const cleanNum = settings.whatsapp.replace(/[^0-9]/g, "");
    return `https://wa.me/${cleanNum}?text=${encodeURIComponent(settings.whatsapp_message)}`;
  };

  // Master product search and filtering logic
  const filteredProducts = products.filter((prod) => {
    const matchesSearch = 
      prod.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      prod.brand.toLowerCase().includes(searchQuery.toLowerCase()) ||
      prod.description.toLowerCase().includes(searchQuery.toLowerCase());
      
    const matchesCategory = 
      selectedCategoryId === "all" || 
      prod.category_id === selectedCategoryId;
      
    return matchesSearch && matchesCategory;
  });

  const getCategoryName = (catId: string) => {
    const found = categories.find((c) => c.id === catId);
    return found ? found.name : "Other Category";
  };

  // Auto scroll to prices list when category pill clicked
  const handleCategoryFilterSelect = (catId: string) => {
    const foundCat = categories.find((c) => c.id === catId);
    if (foundCat) {
      const slug = getSlug(foundCat.name);
      window.history.pushState({}, "", `/${slug}/jamui`);
      setActiveSeoCategory(foundCat);
      setActiveSeoCity("jamui");
      setCurrentPage("category");
    } else {
      window.history.pushState({}, "", "/");
      setCurrentPage("home");
    }
  };

  // Helper SQL schema query generator for Copy Action
  const copySqlSchema = () => {
    const sqlText = `
-- -------------------------------------------------------------
-- INFRADIRECT COMPATIBLE SUPABASE TABLE INIT SQL CONFIGURATION
-- -------------------------------------------------------------

-- 1. Create categories Table
create table if not exists categories (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  image text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 2. Create products Table
create table if not exists products (
  id uuid default gen_random_uuid() primary key,
  category_id uuid references categories(id) on delete cascade not null,
  name text not null,
  image text,
  brand text,
  description text,
  unit text not null,
  price numeric not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 3. Create settings Table
create table if not exists settings (
  id bigint primary key generated always as identity,
  phone text not null,
  whatsapp text not null,
  business_name text not null,
  address text not null,
  whatsapp_message text not null
);

-- 4. Seed initial layout row in settings
insert into settings (phone, whatsapp, business_name, address, whatsapp_message)
values ('${settings.phone}', '${settings.whatsapp}', '${settings.business_name}', '${settings.address}', '${settings.whatsapp_message}');
`;
    navigator.clipboard.writeText(sqlText);
    showAlert("success", "Supabase DB schema SQL copied to clipboard!");
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans transition-colors duration-300">
      
      {/* Dynamic Global Top Banner Alerts */}
      <AnimatePresence>
        {alertMessage && (
          <motion.div
            initial={{ opacity: 0, y: -50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -50 }}
            className={`fixed top-4 left-4 right-4 z-50 p-4 rounded-xl shadow-xl flex items-center justify-between pointer-events-auto border max-w-lg mx-auto ${
              alertMessage.type === "success" 
                ? "bg-emerald-50 border-emerald-200 text-emerald-800" 
                : "bg-rose-50 border-rose-200 text-rose-800"
            }`}
          >
            <div className="flex items-center gap-3">
              {alertMessage.type === "success" ? (
                <div className="bg-emerald-100 p-1 rounded-full text-emerald-600"><Check className="h-5 w-5" /></div>
              ) : (
                <div className="bg-rose-100 p-1 rounded-full text-rose-600"><HelpCircle className="h-5 w-5" /></div>
              )}
              <p className="font-medium text-sm">{alertMessage.text}</p>
            </div>
            <button onClick={() => setAlertMessage(null)} className="text-slate-400 hover:text-slate-600">
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* HEADER BAR */}
      <header className="sticky top-0 z-40 bg-white border-b-2 border-slate-200 shadow-sm transition-all duration-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          
          {/* Logo Brand Title */}
          <div 
            onClick={() => { setCurrentPage("home"); setSelectedCategoryId("all"); }}
            className="flex items-center gap-3 cursor-pointer group"
          >
            <div className="bg-orange-600 text-white font-bold p-2.5 rounded-sm flex items-center justify-center shadow-md shadow-orange-600/10 transition-colors">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <span className="font-display font-black text-xl sm:text-2xl tracking-tighter text-slate-900 block uppercase leading-none">
                Infra<span className="text-orange-600">Direct</span>
              </span>
              <span className="text-[10px] font-mono uppercase tracking-widest text-orange-600 font-bold block mt-1 leading-none">
                Direct Rates. Direct Supply.
              </span>
            </div>
          </div>

          {/* Quick Info & Navigation Trigger */}
          <div className="flex items-center gap-2 sm:gap-4">
            
            {/* Supabase Status Indicator Pillar */}
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-sm bg-slate-50 border-2 border-slate-200 text-xs text-slate-500 font-mono font-bold uppercase">
              <span className={`h-2.5 w-2.5 rounded-full ${isSupabase ? 'bg-emerald-500' : 'bg-orange-500 animate-pulse'}`}></span>
              <span>{isSupabase ? 'Supabase Active' : 'Fallback FileDB'}</span>
            </div>

            {currentPage === "home" ? (
              <>
                <button
                  onClick={() => setCurrentPage("admin")}
                  className="flex items-center gap-1.5 px-3 sm:px-4 py-2 text-xs font-black uppercase tracking-wider rounded-sm border-2 border-slate-200 text-slate-600 hover:text-slate-900 hover:border-slate-300 transition-all font-medium"
                >
                  <Lock className="h-3.5 w-3.5 text-orange-600" />
                  <span className="hidden sm:inline">Admin Panel</span>
                </button>

                <a
                  href={getWhatsAppProductUrl({ name: "General Materials Quote", brand: "Direct", price: 0, unit: "Query", id: "query", category_id: "", image: "", description: "" })}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-orange-600 hover:bg-orange-700 text-white font-black text-xs uppercase tracking-wider flex items-center gap-2 px-3.5 sm:px-4 py-3 rounded-sm transition-all shadow-md shadow-orange-600/10"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">Contact Office</span>
                </a>
              </>
            ) : (
              <button
                onClick={() => setCurrentPage("home")}
                className="flex items-center gap-1.5 px-3.5 sm:px-4 py-3 bg-slate-900 hover:bg-orange-600 text-white font-black text-xs uppercase tracking-wider rounded-sm transition-all"
              >
                <ArrowRight className="h-3.5 w-3.5 rotate-180" />
                <span>Exit Admin</span>
              </button>
            )}
            
          </div>
        </div>
      </header>

      {loading ? (
        // Loading State Layout
        <div className="flex-1 flex flex-col items-center justify-center p-8 bg-slate-50">
          <RefreshCw className="h-10 w-10 text-orange-600 animate-spin mb-4" />
          <h3 className="font-display font-medium text-lg text-slate-800">Verifying material price registry...</h3>
          <p className="text-sm text-slate-500 mt-1">Connecting to database backend.</p>
        </div>
      ) : currentPage === "home" ? (
        // MAIN BROWSER LANDING PAGE
        <>
          {/* HERO SEARCH BANNER */}
          <section className="relative overflow-hidden bg-slate-900 py-16 sm:py-20 text-white">
            {/* Visual background architectural details from Design HTML */}
            <div className="absolute -right-16 -bottom-16 w-64 h-64 border-[32px] border-orange-600/20 rotate-12 pointer-events-none"></div>
            
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
              <div className="max-w-3xl">
                
                {/* Tagline Announcement Pillar */}
                <span className="inline-flex items-center gap-1.5 bg-orange-600/20 text-orange-400 font-mono text-[10px] uppercase tracking-wider font-extrabold py-1 px-3 rounded-sm mb-6 border border-orange-600/20">
                  <span className="w-1.5 h-1.5 rounded-full bg-orange-500 inline-block animate-ping"></span>
                  Pricing last updated today
                </span>

                <h1 className="font-display font-black text-4xl sm:text-5xl lg:text-6xl tracking-tighter leading-none text-white uppercase col-span-1">
                  Direct Rates.<br />
                  Direct Supply.<br />
                  <span className="text-orange-600">Better Building.</span>
                </h1>
                
                <p className="mt-4 text-xs sm:text-sm text-slate-300 max-w-2xl font-bold uppercase tracking-wider leading-relaxed">
                  Welcome to <strong className="font-sans font-black text-orange-500">{settings.business_name}</strong>. We deliver building materials direct from manufacturing yards and quarries to your job site. Real-time rates, zero middlemen.
                </p>

                {/* Instant Search Bar */}
                <div className="mt-8 max-w-xl">
                  <div className="flex gap-0 border-4 border-white/10 rounded-sm overflow-hidden bg-white text-slate-900 max-w-xl shadow-xl">
                    <div className="flex-1 flex items-center px-4 gap-2 text-slate-900">
                      <Search className="h-5 w-5 text-slate-400 shrink-0" />
                      <input 
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search Cement, TMT Bars, Bricks..."
                        className="w-full bg-transparent border-0 focus:outline-none focus:ring-0 text-sm py-4 font-semibold text-slate-900"
                      />
                      {searchQuery && (
                        <button onClick={() => setSearchQuery("")} className="text-xs text-slate-500 hover:text-slate-900 px-1.5 py-0.5 font-bold font-mono uppercase bg-slate-100 rounded-sm">Clear</button>
                      )}
                    </div>
                    <button 
                      onClick={() => {
                        if (priceSectionRef.current) {
                          priceSectionRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
                        }
                      }}
                      className="bg-orange-600 hover:bg-orange-700 text-white font-black uppercase tracking-tight px-6 sm:px-8 text-xs sm:text-sm transition-colors cursor-pointer"
                    >
                      Search
                    </button>
                  </div>
                </div>

                {/* Call-to-actions buttons */}
                <div className="mt-8 flex flex-wrap gap-4 items-center">
                  <span className="text-slate-400 text-[10px] uppercase tracking-wider font-extrabold font-mono">Instant Support:</span>
                  <a
                    href={getCallUrl()}
                    className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 border-2 border-slate-700 text-white font-bold text-xs uppercase tracking-wider px-4 py-2.5 rounded-sm transition-all"
                  >
                    <Phone className="h-3.5 w-3.5 text-orange-500" />
                    <span>Call Sales Office</span>
                  </a>
                  <a
                    href={getGeneralWhatsAppUrl()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white font-bold text-xs uppercase tracking-wider px-4 py-2.5 rounded-sm transition-all shadow-md shadow-green-600/10"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    <span>WhatsApp Enquiry</span>
                  </a>
                </div>

              </div>
            </div>
          </section>

          {/* MAIN CATEGORIES WRAPPER */}
          <section className="bg-slate-50 py-12 sm:py-16">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              
              <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 pb-3 border-b-2 border-slate-200">
                <div>
                  <h2 className="font-display font-black text-2xl tracking-tight text-slate-900 sm:text-3xl uppercase">
                    Market Categories
                  </h2>
                  <p className="text-xs font-bold text-orange-600 uppercase tracking-widest mt-1">Select an industry category below to filter target pricing rates</p>
                </div>
                <button
                  onClick={() => handleCategoryFilterSelect("all")}
                  className="mt-4 md:mt-0 text-orange-600 hover:text-orange-700 font-black text-xs uppercase tracking-wider flex items-center gap-1 border-b-2 border-orange-600 pb-0.5"
                >
                  View All Products <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Grid lists of Categories */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
                {categories.map((cat) => (
                  <div
                    key={cat.id}
                    onClick={() => handleCategoryFilterSelect(cat.id)}
                    className={`cursor-pointer overflow-hidden bg-white border-2 transition-all duration-200 hover:-translate-y-0.5 flex flex-col justify-between rounded-sm ${
                      selectedCategoryId === cat.id 
                        ? "border-orange-600 ring-2 ring-orange-600/10" 
                        : "border-slate-200"
                    }`}
                  >
                    <div className="relative h-24 sm:h-28 bg-slate-200 overflow-hidden">
                      <img 
                        src={cat.image} 
                        alt={cat.name}
                        referrerPolicy="no-referrer"
                        className="object-cover w-full h-full transform transition hover:scale-102 duration-500"
                        onError={(e) => {
                          e.currentTarget.src = "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.0.3";
                        }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent"></div>
                      <div className="absolute bottom-2.5 left-3 right-3 text-white font-display font-bold text-xs uppercase tracking-tight leading-tight select-none">
                        {cat.name}
                      </div>
                    </div>
                    <div className={`p-2.5 flex items-center justify-between text-[10px] font-mono font-bold uppercase ${selectedCategoryId === cat.id ? 'bg-orange-50 text-orange-700' : 'bg-slate-50 text-slate-400'}`}>
                      <span>Inventory Available</span>
                      <ChevronRightTiny className={`h-3.5 w-3.5 ${selectedCategoryId === cat.id ? 'text-orange-600' : 'text-slate-300'}`} />
                    </div>
                  </div>
                ))}
              </div>

            </div>
          </section>

          {/* LATEST RATES LIST */}
          <section ref={priceSectionRef} className="bg-slate-100 py-12 sm:py-16 border-t-2 border-slate-200 flex-1">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              
              {/* Header section of products catalog */}
              <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4 pb-4 border-b-2 border-slate-200">
                <div>
                  <h2 className="font-display font-black text-2xl tracking-tighter text-slate-900 sm:text-3xl uppercase flex items-center gap-2">
                    Live Wholesale Building Material Rates
                  </h2>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1.5">
                    Showing {filteredProducts.length} accurate price listings
                    {selectedCategoryId !== "all" && ` under "${getCategoryName(selectedCategoryId)}"`}
                    {searchQuery && ` matching "${searchQuery}"`}
                  </p>
                </div>

                {/* Filter Pills list slider */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    onClick={() => handleCategoryFilterSelect("all")}
                    className={`px-3 py-1.5 text-[10px] font-black uppercase tracking-widest font-mono border-2 transition-all rounded-sm ${
                      selectedCategoryId === "all"
                        ? "bg-slate-900 border-slate-900 text-white"
                        : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    All Rates
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat.id}
                      onClick={() => handleCategoryFilterSelect(cat.id)}
                      className={`px-3 py-1.5 text-[10px] font-black uppercase tracking-widest font-mono border-2 transition-all rounded-sm ${
                        selectedCategoryId === cat.id
                          ? "bg-orange-600 border-orange-600 text-white"
                          : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Price listing display panel */}
              {filteredProducts.length === 0 ? (
                <div className="bg-white rounded-sm p-12 text-center max-w-xl mx-auto border-2 border-dashed border-slate-300">
                  <Layers className="h-12 w-12 text-slate-300 mx-auto mb-4" />
                  <h3 className="font-display font-black text-lg text-slate-900 uppercase">No Prices Match Filters</h3>
                  <p className="text-xs font-bold text-slate-500 mt-2 max-w-sm mx-auto uppercase tracking-wide">
                    We couldn't locate active materials or brand prices fitting "{searchQuery || 'this category'}". Please try general terms or click another category.
                  </p>
                  <button
                    onClick={() => { setSelectedCategoryId("all"); setSearchQuery(""); }}
                    className="mt-6 px-4 py-2.5 text-xs font-black uppercase tracking-wider bg-slate-900 text-white rounded-sm hover:bg-orange-600 transition-colors"
                  >
                    Reset Filter Parameters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                  {filteredProducts.map((prod) => (
                    <div
                      key={prod.id}
                      onClick={() => setSelectedProduct(prod)}
                      className="group cursor-pointer bg-white border-2 border-slate-200 hover:border-orange-600 transition-all duration-250 flex flex-col justify-between rounded-sm"
                    >
                      {/* Product Image Cover banner */}
                      <div>
                        <div className="relative h-44 bg-slate-200 overflow-hidden border-b border-slate-200">
                          <img 
                            src={prod.image} 
                            alt={prod.name}
                            referrerPolicy="no-referrer"
                            className="object-cover w-full h-full transform transition duration-500 group-hover:scale-102"
                            onError={(e) => {
                              e.currentTarget.src = "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.0.3";
                            }}
                          />
                          <div className="absolute top-2.5 left-2.5 bg-slate-900/95 px-2.5 py-1 text-[9px] font-mono tracking-wider text-slate-200 uppercase font-black">
                            {prod.brand}
                          </div>
                          {/* Unit display ribbon */}
                          <div className="absolute bottom-2.5 right-2.5 bg-orange-600 text-white px-2.5 py-1 text-[10px] font-black uppercase tracking-wider">
                            Per {prod.unit}
                          </div>
                        </div>

                        {/* Text descriptions */}
                        <div className="p-4">
                          <span className="text-[9px] uppercase font-mono tracking-widest font-black text-orange-650 block mb-1">
                            {getCategoryName(prod.category_id)}
                          </span>
                          <h3 className="font-display font-extrabold text-base text-slate-900 line-clamp-1 leading-tight group-hover:text-orange-600 transition-colors uppercase">
                            {prod.name}
                          </h3>
                          <p className="text-slate-500 text-xs mt-1.5 line-clamp-2 leading-relaxed">
                            {prod.description}
                          </p>
                        </div>
                      </div>

                      {/* Pricing and Action deck */}
                      <div className="px-4 pb-4 pt-2.5 bg-slate-50 border-t border-slate-200">
                        <div className="flex items-baseline justify-between mb-3">
                          <div>
                            <span className="text-[9px] uppercase font-mono tracking-wider text-slate-400 font-extrabold block mb-0.5">Rate Estimate</span>
                            <div className="flex items-baseline gap-1">
                              <span className="font-mono text-xl font-black text-slate-900">
                                ₹{prod.price.toLocaleString()}
                              </span>
                              <span className="text-slate-400 text-[10px] font-mono uppercase">/{prod.unit}</span>
                            </div>
                          </div>
                          <div className="text-right flex flex-col items-end">
                            <span className="text-[9px] uppercase font-mono tracking-wider text-slate-400 font-extrabold block mb-0.5">Updated</span>
                            <span className="text-slate-500 text-[10px] font-bold flex items-center gap-1">
                              <Clock className="h-3 w-3 inline text-orange-600" />
                              {prod.updated_at ? new Date(prod.updated_at).toLocaleDateString() : "Just Now"}
                            </span>
                          </div>
                        </div>

                        {/* Customer call/WA actions */}
                        <div className="grid grid-cols-2 border-t border-slate-200 mt-3 pt-3 gap-2">
                          <button
                            onClick={(e) => { e.stopPropagation(); window.location.href = getCallUrl(); }}
                            className="py-2.5 text-center text-xs font-black uppercase border-2 border-slate-200 text-slate-800 hover:bg-slate-900 hover:text-white hover:border-slate-900 transition-all rounded-sm flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <Phone className="h-3.5 w-3.5 text-orange-600" />
                            <span>Call Seller</span>
                          </button>
                          <a
                            href={getWhatsAppProductUrl(prod)}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="py-2.5 text-center text-xs font-black uppercase bg-green-600 text-white hover:bg-green-700 transition-all rounded-sm flex items-center justify-center gap-1"
                          >
                            <MessageSquare className="h-3.5 w-3.5" />
                            <span>WhatsApp</span>
                          </a>
                        </div>
                      </div>

                    </div>
                  ))}
                </div>
              )}

            </div>
          </section>

          {/* DEDICATED OVERVIEW PRODUCT PANEL (MODAL) */}
          <AnimatePresence>
            {selectedProduct && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
              >
                <motion.div
                  initial={{ scale: 0.95, y: 20 }}
                  animate={{ scale: 1, y: 0 }}
                  exit={{ scale: 0.95, y: 20 }}
                  className="bg-white rounded-sm overflow-hidden max-w-2xl w-full shadow-2xl relative border-2 border-slate-200 flex flex-col max-h-[90vh]"
                >
                  
                  {/* Close floating button */}
                  <button 
                    onClick={() => setSelectedProduct(null)}
                    className="absolute top-4 right-4 bg-slate-900/90 hover:bg-slate-950 text-white p-2 rounded-sm transition-all z-10 cursor-pointer"
                  >
                    <X className="h-5 w-5" />
                  </button>

                  <div className="overflow-y-auto flex-1">
                    <div className="relative h-64 sm:h-80 bg-slate-200">
                      <img 
                        src={selectedProduct.image} 
                        alt={selectedProduct.name}
                        referrerPolicy="no-referrer"
                        className="object-cover w-full h-full"
                        onError={(e) => {
                          e.currentTarget.src = "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.0.3";
                        }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-transparent to-transparent"></div>
                      <div className="absolute bottom-6 left-6 right-6 text-white text-left">
                        <span className="font-mono text-[9px] md:text-xs font-black uppercase py-1 px-2.5 rounded-sm bg-orange-600 text-white inline-block mb-2">
                          {selectedProduct.brand}
                        </span>
                        <h2 className="font-display font-black text-xl sm:text-2xl lg:text-3xl tracking-tight leading-tight uppercase">
                          {selectedProduct.name}
                        </h2>
                      </div>
                    </div>

                    <div className="p-6">
                      
                      {/* Product categories categorization metadata */}
                      <div className="grid grid-cols-2 gap-4 text-left border-b-2 border-slate-105 pb-5 mb-5 font-mono text-[11px] uppercase font-bold text-slate-500">
                        <div>
                          <span className="text-slate-400 block mb-0.5">Category Classification</span>
                          <span className="text-slate-800">{getCategoryName(selectedProduct.category_id)}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block mb-0.5">Price Unit Scale</span>
                          <span className="text-slate-800">Per {selectedProduct.unit} (Trade Rate)</span>
                        </div>
                      </div>

                      {/* Product Descriptions details */}
                      <p className="text-slate-600 text-sm leading-relaxed text-left">
                        {selectedProduct.description}
                      </p>

                      {/* Specific price metrics */}
                      <div className="mt-8 bg-slate-50 border-2 border-slate-200 p-5 rounded-sm flex items-center justify-between">
                        <div>
                          <span className="font-mono text-[9px] uppercase text-slate-400 font-black block mb-0.5">Direct Rate Estimate</span>
                          <div className="flex items-baseline gap-1">
                            <span className="font-mono text-3xl font-black text-slate-900">
                              ₹{selectedProduct.price.toLocaleString()}
                            </span>
                            <span className="text-slate-500 font-mono text-sm leading-none uppercase">/{selectedProduct.unit}</span>
                          </div>
                        </div>

                        <div className="text-right">
                          <span className="font-mono text-[9px] uppercase text-slate-400 font-black block mb-1">Standard Update Stamp</span>
                          <span className="text-slate-500 text-xs font-bold flex items-center gap-1.5 justify-end">
                            <Clock className="h-4 w-4 text-orange-600" />
                            {selectedProduct.updated_at ? new Date(selectedProduct.updated_at).toLocaleString() : "Just Now"}
                          </span>
                        </div>
                      </div>

                    </div>
                  </div>

                  {/* Immediate Action Center Overlay */}
                  <div className="bg-slate-100 p-5 border-t-2 border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      onClick={() => { setSelectedProduct(null); window.location.href = getCallUrl(); }}
                      className="bg-slate-900 hover:bg-black text-white font-black text-center py-3.5 rounded-sm flex items-center justify-center gap-2 transition text-xs uppercase tracking-wider cursor-pointer"
                    >
                      <Phone className="h-4 w-4 text-orange-500" />
                      <span>CALL OFFICE NOW</span>
                    </button>
                    <a
                      href={getWhatsAppProductUrl(selectedProduct)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bg-green-600 hover:bg-green-700 text-white font-black text-center py-3.5 rounded-sm flex items-center justify-center gap-2 transition text-xs uppercase tracking-wider"
                    >
                      <MessageSquare className="h-4 w-4" />
                      <span>WHATSAPP INQUIRY</span>
                    </a>
                  </div>

                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* GEOLOCATION / LOCATION SECTION */}
          <section className="bg-slate-50 border-t-2 border-slate-200 py-12">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center sm:text-left grid grid-cols-1 md:grid-cols-3 gap-8">
              
              <div className="flex gap-4">
                <div className="bg-orange-50 border border-orange-250 border-orange-200 rounded-sm p-3 text-orange-600 h-fit self-start"><MapPin className="h-6 w-6" /></div>
                <div>
                  <h4 className="font-display font-black text-slate-900 uppercase text-xs tracking-wider">Business Address</h4>
                  <p className="text-slate-600 mt-1.5 text-sm leading-relaxed">{settings.address}</p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="bg-orange-50 border border-orange-250 border-orange-200 rounded-sm p-3 text-orange-600 h-fit self-start"><Clock className="h-6 w-6" /></div>
                <div>
                  <h4 className="font-display font-black text-slate-900 uppercase text-xs tracking-wider">Operating Working Hours</h4>
                  <p className="text-slate-600 mt-1.5 text-sm leading-relaxed">
                    Monday to Saturday: <strong className="text-slate-800">8:00 AM - 7:00 PM</strong><br />
                    Sunday: Closed
                  </p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="bg-orange-50 border border-orange-250 border-orange-200 rounded-sm p-3 text-orange-600 h-fit self-start"><ShoppingBag className="h-6 w-6" /></div>
                <div>
                  <h4 className="font-display font-black text-slate-900 uppercase text-xs tracking-wider">Material Logistics</h4>
                  <p className="text-slate-600 mt-1.5 text-sm leading-relaxed">
                    Direct on-site drop-off logistics to Jamui, Lakhisarai, Munger, Nawada, Gidhaur, Sono &amp; surrounding areas.
                  </p>
                </div>
              </div>

            </div>
          </section>

          {/* REGULAR FOOTER CONTAINER */}
          <footer className="bg-slate-900 text-slate-400 py-12 border-t-2 border-slate-800 mt-auto">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center md:text-left">
              <div className="flex flex-col md:flex-row items-center justify-between gap-6 pb-8 border-b-2 border-slate-800">
                <div>
                  <h3 className="font-display font-black text-lg text-white uppercase tracking-tight">
                    InfraDirect Building Materials Portal
                  </h3>
                  <p className="text-slate-500 text-xs mt-1.5 uppercase font-bold tracking-wider leading-relaxed">
                    Direct Rates. Direct Supply. Better Building. Built for contractors and site engineers.
                  </p>
                </div>
                
                <div className="flex items-center gap-4">
                  <a href={getCallUrl()} className="text-xs font-black uppercase tracking-wider text-slate-300 hover:text-white flex items-center gap-1 bg-slate-800 border border-slate-705 border-slate-700 py-3 px-4 rounded-sm">
                    <Phone className="h-3.5 w-3.5 text-orange-500" />
                    <span>Call Sales Support stamps</span>
                  </a>
                  <a href={getGeneralWhatsAppUrl()} target="_blank" rel="noopener" className="text-xs font-black uppercase tracking-wider text-slate-300 hover:text-white flex items-center gap-1 bg-green-650 bg-green-600 py-3 px-4 rounded-sm">
                    <MessageSquare className="h-3.5 w-3.5" />
                    <span>WhatsApp Direct</span>
                  </a>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-8 text-xs text-slate-500 font-bold uppercase tracking-wider">
                <p>&copy; {new Date().getFullYear()} InfraDirect. Beautifully crafted geometric balance theme.</p>
                <div className="flex items-center gap-4 font-black">
                  <button onClick={() => setCurrentPage("admin")} className="text-slate-400 hover:text-orange-500 flex items-center gap-1.5 transition-colors cursor-pointer">
                    <Lock className="h-3 w-3 text-orange-600" />
                    <span>Admin Operations Portal</span>
                  </button>
                  <a href="/sitemap.xml" target="_blank" className="hover:text-white flex items-center gap-1">
                    <span>Sitemap</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            </div>
          </footer>
        </>
      ) : currentPage === "category" && activeSeoCategory ? (
        <CategoryPage
          category={activeSeoCategory}
          cityName={activeSeoCity}
          allCategories={categories}
          products={products}
          settings={settings}
          onNavigateHome={handleNavigateHome}
          onNavigateCategory={handleNavigateCategory}
          onSelectProduct={setSelectedProduct}
          getCallUrl={getCallUrl}
          getWhatsAppProductUrl={getWhatsAppProductUrl}
        />
      ) : (
        // ADMINISTRATIVE CONTROL BOARD
        <div className="flex-1 bg-slate-50 py-8 sm:py-12">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            
            {/* Header administrative indicator block */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4">
              <div>
                <span className="text-[10px] uppercase font-mono tracking-wider font-extrabold text-amber-600 bg-amber-100 py-1 px-3 rounded-md mb-2 inline-block">
                  Authorized Admin Controller
                </span>
                <h1 className="font-display font-black text-2xl sm:text-3xl text-slate-900 leading-none">
                  InfraDirect Control Panel
                </h1>
                <p className="text-slate-500 text-xs mt-1">Manage wholesale inventory, update daily category prices, and adjust hotline directories.</p>
              </div>

              {adminToken && (
                <button
                  onClick={handleAdminLogout}
                  className="bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold uppercase tracking-wider px-4 py-2.5 rounded-xl border border-rose-200 transition-all flex items-center gap-2 self-start sm:self-center"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Admin Signout</span>
                </button>
              )}
            </div>

            {/* UNSECURED/LOGIN CHALLENGE WINDOW */}
            {!adminToken ? (
              <div className="max-w-md mx-auto bg-white rounded-sm p-6 sm:p-8 border-2 border-slate-200 shadow-xl mt-8">
                <div className="text-center mb-6">
                  <div className="bg-orange-50 text-orange-600 p-4 rounded-full w-fit mx-auto mb-3">
                    <Lock className="h-6 w-6" />
                  </div>
                  <h2 className="font-display font-black text-xl text-slate-900 uppercase">Administrator Sign In</h2>
                  <p className="text-slate-500 text-xs mt-1 uppercase font-bold tracking-wider">Enter security password to unlock the database dashboard.</p>
                </div>

                <form onSubmit={handleAdminLogin} className="space-y-4">
                  <div>
                    <label className="text-xs font-black uppercase tracking-widest text-slate-500 font-mono block mb-1.5">Admin Security Password</label>
                    <input
                      type="password"
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      placeholder="Enter administrator password..."
                      className="w-full text-slate-800 bg-slate-50 border-2 border-slate-200 focus:bg-white focus:ring-2 focus:ring-orange-600/20 focus:border-orange-600 rounded-sm px-4 py-3 text-sm focus:outline-none placeholder-slate-400 font-bold font-mono"
                    />
                    <p className="text-[10px] text-slate-400 mt-1.5 font-bold uppercase tracking-wide">⚠️ Default password configured is <strong className="font-mono text-slate-700">admin123</strong></p>
                  </div>

                  {authError && (
                    <div className="bg-rose-50 border-2 border-rose-200 text-rose-805 p-3 rounded-sm text-xs font-bold uppercase leading-5">
                      {authError}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={authLoading}
                    className="w-full bg-orange-600 hover:bg-orange-700 disabled:bg-slate-350 disabled:bg-slate-300 font-black text-center py-3.5 text-white font-mono text-xs uppercase tracking-widest rounded-sm transition cursor-pointer"
                  >
                    {authLoading ? "Verifying..." : "Unlock Controls Dashboard"}
                  </button>
                </form>
              </div>
            ) : (
              // FULL RESTRICTED MANAGEMENT DASHBOARD
              <div className="space-y-8">
                
                {/* Supabase dynamic fallback help banner */}
                {!isSupabase && (
                  <div className="bg-gradient-to-r from-orange-50 to-orange-100/50 border-2 border-orange-200 p-5 rounded-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                    <div className="flex gap-3">
                      <div className="bg-orange-600 text-white p-2.5 rounded-sm h-fit self-start md:self-center"><Database className="h-5 w-5" /></div>
                      <div>
                        <h4 className="font-display font-black text-sm text-slate-900 uppercase leading-tight">Running in Embedded Mode (Local FileDB Storage)</h4>
                        <p className="text-slate-600 text-xs mt-0.5 font-semibold">Perfect for live preview testing! All changes you make now are fully persistent in local JSON files. Provide Supabase environment keys to switch to your remote SQL database.</p>
                      </div>
                    </div>
                    <button 
                      onClick={() => setAdminTab("docs")}
                      className="text-orange-600 bg-orange-100/50 hover:bg-orange-100 border-2 border-orange-200 font-bold px-4 py-2 rounded-sm text-xs flex items-center gap-1 whitespace-nowrap self-start md:self-center cursor-pointer"
                    >
                      <span>Setup Supabase</span>
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                )}
                     {/* Tab layout selectors */}
                <div className="flex flex-wrap border-b-2 border-slate-205 border-slate-200 gap-2">
                  <button
                    onClick={() => setAdminTab("products")}
                    className={`pb-3.5 px-4 font-mono text-xs uppercase tracking-wider font-bold border-b-2 transition-all ${
                      adminTab === "products" 
                        ? "border-orange-600 text-slate-950" 
                        : "border-transparent text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    Products List ({products.length})
                  </button>
                  <button
                    onClick={() => setAdminTab("categories")}
                    className={`pb-3.5 px-4 font-mono text-xs uppercase tracking-wider font-bold border-b-2 transition-all ${
                      adminTab === "categories" 
                        ? "border-orange-600 text-slate-950" 
                        : "border-transparent text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    Categories List ({categories.length})
                  </button>
                  <button
                    onClick={() => setAdminTab("settings")}
                    className={`pb-3.5 px-4 font-mono text-xs uppercase tracking-wider font-bold border-b-2 transition-all ${
                      adminTab === "settings" 
                        ? "border-orange-600 text-slate-950" 
                        : "border-transparent text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    Contact Settings
                  </button>
                  <button
                    onClick={() => setAdminTab("docs")}
                    className={`pb-3.5 px-4 font-mono text-xs uppercase tracking-wider font-bold border-b-2 transition-all flex items-center gap-1.5 ${
                      adminTab === "docs" 
                        ? "border-orange-600 text-slate-950" 
                        : "border-transparent text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    <Database className="h-3.5 w-3.5 text-orange-600" />
                    <span>Supabase SQL Console</span>
                  </button>
                </div>

                {/* VIEW OF TAB: PRODUCTS PANEL */}
                {adminTab === "products" && (
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <h3 className="font-display font-extrabold text-xl text-slate-900">Manage Material Inventory</h3>
                      <button
                        onClick={() => {
                          setProdEditingId(null);
                          setProdFormCategoryId(categories[0]?.id || "");
                          setProdFormName("");
                          setProdFormImage("");
                          setProdFormBrand("");
                          setProdFormDescription("");
                          setProdFormUnit("Bag");
                          setProdFormPrice("");
                          setProdImagePreview("");
                          setProdFormOpen(true);
                        }}
                        className="bg-amber-500 hover:bg-amber-600 font-bold px-4 py-2.5 rounded-xl text-xs uppercase tracking-wider font-mono text-slate-950 flex items-center gap-1.5 shadow"
                      >
                        <Plus className="h-4 w-4" />
                        <span>Add New Material Price</span>
                      </button>
                    </div>

                    {/* Table lists of active material items */}
                    <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
                      <div className="overflow-x-auto no-scrollbar">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="bg-slate-50 text-slate-400 border-b border-slate-100 text-[10px] font-mono uppercase tracking-wider font-black select-none">
                              <th className="py-4 px-6">Material details</th>
                              <th className="py-4 px-6">Category Classification</th>
                              <th className="py-4 px-6">Live Price Rate</th>
                              <th className="py-4 px-6">Brand Index</th>
                              <th className="py-4 px-6 text-center">Operation Panel</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 text-sm">
                            {products.length === 0 ? (
                              <tr>
                                <td colSpan={5} className="py-12 text-center text-slate-400">
                                  No products configured yet. Click "Add New Material Price" to populate your inventory grid.
                                </td>
                              </tr>
                            ) : (
                              products.map((prod) => (
                                <tr key={prod.id} className="hover:bg-slate-50/50 transition">
                                  <td className="py-4 px-6">
                                    <div className="flex items-center gap-3">
                                      <img 
                                        src={prod.image} 
                                        alt={prod.name}
                                        referrerPolicy="no-referrer"
                                        className="h-12 w-12 rounded-xl object-cover border bg-slate-100" 
                                        onError={(e) => {
                                          e.currentTarget.src = "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.0.3";
                                        }}
                                      />
                                      <div>
                                        <div className="font-extrabold text-slate-900 leading-tight">{prod.name}</div>
                                        <div className="text-[10px] text-slate-400 mt-1 uppercase tracking-wider font-semibold font-mono">Last updated: {prod.updated_at ? new Date(prod.updated_at).toLocaleDateString() : "Never"}</div>
                                      </div>
                                    </div>
                                  </td>
                                  <td className="py-4 px-6 font-semibold text-slate-600">
                                    {getCategoryName(prod.category_id)}
                                  </td>
                                  <td className="py-4 px-6 font-mono font-bold text-slate-900">
                                    ₹{prod.price.toLocaleString()} <span className="text-slate-400 font-normal lowercase text-xs">/ {prod.unit}</span>
                                  </td>
                                  <td className="py-4 px-6">
                                    <span className="px-2.5 py-1 bg-slate-100 border text-slate-600 rounded-md text-xs font-bold uppercase tracking-wider font-mono">{prod.brand}</span>
                                  </td>
                                  <td className="py-4 px-6">
                                    <div className="flex items-center justify-center gap-2">
                                      <button
                                        onClick={() => handleEditProduct(prod)}
                                        className="p-2 text-slate-500 hover:text-amber-600 hover:bg-amber-50 rounded-xl transition-all"
                                        title="Edit Product"
                                      >
                                        <Edit className="h-4.5 w-4.5" />
                                      </button>
                                      <button
                                        onClick={() => handleDeleteProduct(prod.id, prod.name)}
                                        className="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all"
                                        title="Delete Product"
                                      >
                                        <Trash2 className="h-4.5 w-4.5" />
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

                {/* VIEW OF TAB: CATEGORIES PANEL */}
                {adminTab === "categories" && (
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <h3 className="font-display font-black text-xl text-slate-900 uppercase">Manage Material Classifications</h3>
                      <button
                        onClick={() => {
                          setCatEditingId(null);
                          setCatFormName("");
                          setCatFormImage("");
                          setCatImagePreview("");
                          setCatFormOpen(true);
                        }}
                        className="bg-orange-600 hover:bg-orange-700 font-extrabold px-4 py-2.5 rounded-sm text-xs uppercase tracking-widest font-mono text-white flex items-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="h-4 w-4" />
                        <span>Add New Category</span>
                      </button>
                    </div>

                    {/* Table lists of categorizations info */}
                    <div className="bg-white rounded-sm border-2 border-slate-200 overflow-hidden shadow-sm">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50 text-slate-400 border-b border-slate-100 text-[10px] font-mono uppercase tracking-wider font-black select-none">
                            <th className="py-4 px-6">Category Classification</th>
                            <th className="py-4 px-6 text-center">Products Bound</th>
                            <th className="py-4 px-6 text-center">Operation Panel</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-sm">
                          {categories.length === 0 ? (
                            <tr>
                              <td colSpan={3} className="py-12 text-center text-slate-400">
                                No categories defined. Click "Add New Category" to start classification listings.
                              </td>
                            </tr>
                          ) : (
                            categories.map((cat) => {
                              const itemVal = products.filter((p) => p.category_id === cat.id).length;
                              return (
                                <tr key={cat.id} className="hover:bg-slate-50/50 transition">
                                  <td className="py-4 px-6">
                                    <div className="flex items-center gap-3">
                                      <img 
                                        src={cat.image} 
                                        alt={cat.name} 
                                        referrerPolicy="no-referrer"
                                        className="h-10 w-10 rounded-lg object-cover border bg-slate-100"
                                        onError={(e) => {
                                          e.currentTarget.src = "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.0.3";
                                        }}
                                      />
                                      <span className="font-extrabold text-slate-900 text-base">{cat.name}</span>
                                    </div>
                                  </td>
                                  <td className="py-4 px-6 text-center font-mono font-bold text-slate-500">
                                    {itemVal} product{itemVal !== 1 ? 's' : ''}
                                  </td>
                                  <td className="py-4 px-6">
                                    <div className="flex items-center justify-center gap-2">
                                      <button
                                        onClick={() => handleEditCategory(cat)}
                                        className="p-2 text-slate-500 hover:text-amber-600 hover:bg-amber-50 rounded-xl transition-all"
                                        title="Edit Category Name & Cover"
                                      >
                                        <Edit className="h-4.5 w-4.5" />
                                      </button>
                                      <button
                                        onClick={() => handleDeleteCategory(cat.id, cat.name)}
                                        className="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all"
                                        title="Delete Category"
                                      >
                                        <Trash2 className="h-4.5 w-4.5" />
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* VIEW OF TAB: SETTINGS PANEL */}
                {adminTab === "settings" && (
                  <div className="max-w-2xl bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm">
                    <h3 className="font-display font-extrabold text-xl text-slate-900 mb-6">Update Desk Contacts &amp; Parameters</h3>
                    
                    <form onSubmit={handleSaveSettings} className="space-y-6">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="text-xs font-bold uppercase tracking-wider text-slate-500 font-mono block mb-1.5">Business Name</label>
                          <input
                            type="text"
                            value={setFormBusinessName}
                            onChange={(e) => setSetFormBusinessName(e.target.value)}
                            className="w-full text-slate-800 bg-slate-50 border border-slate-200 focus:bg-white focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 rounded-xl px-4 py-3 text-sm focus:outline-none"
                            placeholder="InfraDirect Building Co..."
                          />
                        </div>
                        <div>
                          <label className="text-xs font-bold uppercase tracking-wider text-slate-500 font-mono block mb-1.5">Hotline Phone Number (Raw Call Dial)</label>
                          <input
                            type="text"
                            value={setFormPhone}
                            onChange={(e) => setSetFormPhone(e.target.value)}
                            className="w-full text-slate-800 bg-slate-50 border border-slate-200 focus:bg-white focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 rounded-xl px-4 py-3 text-sm focus:outline-none"
                            placeholder="+919113654321"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="text-xs font-bold uppercase tracking-wider text-slate-500 font-mono block mb-1.5">WhatsApp Mobile Handle (Pure Digits with Country Code)</label>
                          <input
                            type="text"
                            value={setFormWhatsapp}
                            onChange={(e) => setSetFormWhatsapp(e.target.value)}
                            className="w-full text-slate-800 bg-slate-50 border border-slate-200 focus:bg-white focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 rounded-xl px-4 py-3 text-sm focus:outline-none"
                            placeholder="919113654321"
                          />
                          <p className="text-[10px] text-slate-400 mt-1 font-semibold">Do NOT insert spaces, symbols, or leading zeros (e.g. use 91 for India suffix before mobile digits).</p>
                        </div>
                        <div>
                          <label className="text-xs font-bold uppercase tracking-wider text-slate-500 font-mono block mb-1.5">Corporate Office Address</label>
                          <input
                            type="text"
                            value={setFormAddress}
                            onChange={(e) => setSetFormAddress(e.target.value)}
                            className="w-full text-slate-800 bg-slate-50 border border-slate-200 focus:bg-white focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 rounded-xl px-4 py-3 text-sm focus:outline-none"
                            placeholder="Railway Station Road, JAMUI, Bihar"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="text-xs font-bold uppercase tracking-wider text-slate-500 font-mono block mb-1.5">Default WhatsApp Text Message Template</label>
                        <textarea
                          rows={3}
                          value={setFormWhatsappMessage}
                          onChange={(e) => setSetFormWhatsappMessage(e.target.value)}
                          className="w-full text-slate-800 bg-slate-50 border border-slate-200 focus:bg-white focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 rounded-xl px-4 py-3 text-sm focus:outline-none"
                          placeholder="Hello InfraDirect, I am interested in this material..."
                        />
                        <p className="text-[10px] text-slate-400 mt-1 font-semibold">We automatically append exact product details (name, brand, and live pricing metrics) below this custom introductory line on user triggers.</p>
                      </div>

                      {settingsSuccess && (
                        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl text-xs font-bold font-mono">
                          ✓ Hotlines saved successfully. Database update complete.
                        </div>
                      )}

                      <button
                        type="submit"
                        className="bg-slate-900 hover:bg-slate-800 text-white font-bold px-6 py-3.5 rounded-xl font-mono text-xs uppercase tracking-wider transition shadow-md shadow-slate-950/20"
                      >
                        Keep Hotline Profiles Saved
                      </button>
                    </form>
                  </div>
                )}

                {/* VIEW OF TAB: DATABASE CODE CONSOLE */}
                {adminTab === "docs" && (
                  <div className="space-y-6">
                    <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm">
                      <div className="flex items-center gap-3 mb-4">
                        <Database className="h-6 w-6 text-amber-500" />
                        <h3 className="font-display font-extrabold text-xl text-slate-900">Supabase Table Schema Setup Configuration</h3>
                      </div>
                      
                      <p className="text-slate-600 text-sm leading-relaxed mb-6">
                        Provide a schema directory mapping to your external Supabase project as requested. Follow these exact steps to initiate the exact database layout for Category and Product wholesale registries:
                      </p>

                      <ol className="space-y-3.5 text-sm text-slate-600 list-decimal pl-5 mb-8">
                        <li>Log, register or open your custom project on the <a href="https://supabase.com" target="_blank" rel="noopener noreferrer" className="text-amber-600 font-bold hover:underline inline-flex items-center gap-0.5">Supabase Dashboard <ExternalLink className="h-3 w-3 inline" /></a>.</li>
                        <li>Open the relative <strong className="text-slate-800">"SQL Editor"</strong> console from the left navigation tree.</li>
                        <li>In the window, create a new blank query panel.</li>
                        <li>Click the <strong className="text-slate-800">"Copy SQL Schema Setup"</strong> button below to copy the exact tables structures.</li>
                        <li>Paste and hit the <strong className="text-slate-800">"Run / Execute"</strong> controls button inside Supabase.</li>
                        <li>Inject your custom <strong className="text-slate-800">SUPABASE_URL</strong> and <strong className="text-slate-800">SUPABASE_ANON_KEY</strong> parameters inside your app workspace secrets settings. The applet automatically connects!</li>
                      </ol>

                      <button
                        type="button"
                        onClick={copySqlSchema}
                        className="bg-amber-500 hover:bg-amber-600 font-bold px-6 py-3.5 rounded-xl font-mono text-xs uppercase tracking-wider transition shadow-md shadow-amber-500/10 flex items-center justify-center gap-2 text-slate-950"
                      >
                        <Copy className="h-4 w-4" />
                        <span>Copy Supabase SQL Schema Setup</span>
                      </button>
                    </div>
                  </div>
                )}

              </div>
            )}

          </div>
        </div>
      )}

      {/* MODALS PANEL FOR ADMIN ACTIONS CREATION */}

      {/* Category Creation modal */}
      <AnimatePresence>
        {catFormOpen && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-sm overflow-hidden max-w-md w-full shadow-2xl relative border-2 border-slate-200 p-6"
            >
              <div className="flex items-center justify-between mb-4 pb-2 border-b-2 border-slate-200">
                <h3 className="font-display font-black text-lg text-slate-900 uppercase">
                  {catEditingId ? "Edit Category Accent" : "Create New Category Block"}
                </h3>
                <button onClick={() => setCatFormOpen(false)} className="text-slate-400 hover:text-slate-600 p-1 rounded-sm hover:bg-slate-50 cursor-pointer">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleSaveCategory} className="space-y-4">
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500 font-mono block mb-1">Category Classification Name *</label>
                  <input
                    type="text"
                    required
                    value={catFormName}
                    onChange={(e) => setCatFormName(e.target.value)}
                    className="w-full text-slate-800 bg-slate-50 border-2 border-slate-200 focus:bg-white focus:ring-2 focus:ring-orange-600/20 focus:border-orange-600 rounded-sm px-4 py-2.5 text-sm focus:outline-none font-bold"
                    placeholder="e.g., Structural Steel, Heavy Aggregate..."
                  />
                </div>

                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500 font-mono block mb-1">Upload Category Visual Cover</label>
                  <div className="grid grid-cols-1 gap-3">
                    {/* Thumbnail previews */}
                    {catImagePreview && (
                      <div className="relative h-28 w-full rounded-sm overflow-hidden border-2 border-slate-200 bg-slate-100">
                        <img src={catImagePreview} alt="Preview" className="object-cover w-full h-full" />
                        <button 
                          type="button" 
                          onClick={() => { setCatFormImage(""); setCatImagePreview(""); }} 
                          className="absolute top-2 right-2 bg-slate-900/85 hover:bg-slate-950 text-white p-1 rounded-sm cursor-pointer"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    )}
                    
                    <div className="flex items-center justify-center border-2 border-dashed border-slate-200 hover:border-orange-400 rounded-sm p-4 transition duration-200 relative">
                      <input 
                        type="file" 
                        accept="image/*"
                        onChange={(e) => handleFileChange(e, "cat")}
                        className="absolute inset-0 opacity-0 cursor-pointer"
                      />
                      <div className="text-center text-xs text-slate-500 pointer-events-none">
                        <Upload className="h-5 w-5 text-slate-400 mx-auto mb-1.5" />
                        <span className="font-bold text-orange-600 uppercase tracking-wide">Select Image File</span> or drag here
                        <p className="text-[10px] text-slate-400 font-mono mt-0.5 uppercase">JPEG, PNG up to 2MB. Dynamic Base64 generation.</p>
                      </div>
                    </div>

                    <div>
                      <span className="text-[10px] text-slate-400 font-mono text-center block mb-1">OR ENTER ANY PUBLIC DIRECT URL</span>
                      <input
                        type="text"
                        value={catFormImage && !catFormImage.startsWith("data:") ? catFormImage : ""}
                        onChange={(e) => { setCatFormImage(e.target.value); setCatImagePreview(e.target.value); }}
                        className="w-full text-slate-800 bg-slate-50 border-2 border-slate-200 focus:bg-white focus:ring-2 focus:ring-orange-600/20 focus:border-orange-600 rounded-sm px-4 py-2 text-xs focus:outline-none"
                        placeholder="https://images.unsplash.com/... or paste image URL"
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-4 flex items-center justify-end gap-3 border-t-2 border-slate-200">
                  <button 
                    type="button" 
                    onClick={() => setCatFormOpen(false)}
                    className="px-4 py-2 text-slate-650 hover:bg-slate-50 font-black text-xs uppercase tracking-wider rounded-sm border-2 transition cursor-pointer"
                  >
                    Cancel Action
                  </button>
                  <button 
                    type="submit"
                    className="px-5 py-2.5 bg-slate-900 hover:bg-black font-black font-mono text-xs uppercase tracking-wider text-white rounded-sm transition cursor-pointer"
                  >
                    Save Category
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Product Creation modal */}
      <AnimatePresence>
        {prodFormOpen && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-sm overflow-hidden max-w-lg w-full shadow-2xl relative border-2 border-slate-200 p-6 max-h-[95vh] flex flex-col"
            >
              <div className="flex items-center justify-between mb-4 pb-2 border-b-2 border-slate-200 shrink-0">
                <h3 className="font-display font-black text-lg text-slate-900 uppercase">
                  {prodEditingId ? "Edit Wholesale Commodity" : "Add Wholesale Commodity"}
                </h3>
                <button onClick={() => setProdFormOpen(false)} className="text-slate-400 hover:text-slate-605 p-1 rounded-sm hover:bg-slate-50 cursor-pointer">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleSaveProduct} className="space-y-4 overflow-y-auto pr-1 flex-1 text-left">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-500 font-mono block mb-1">Product/Material Name *</label>
                    <input
                      type="text"
                      required
                      value={prodFormName}
                      onChange={(e) => setProdFormName(e.target.value)}
                      className="w-full text-slate-800 bg-slate-50 border-2 border-slate-200 focus:bg-white focus:ring-2 focus:ring-orange-600/20 focus:border-orange-600 rounded-sm px-4 py-2 text-sm focus:outline-none font-bold"
                      placeholder="e.g. Portland Slag Cement (PSC)"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-500 font-mono block mb-1">Category Classification *</label>
                    <select
                      required
                      value={prodFormCategoryId}
                      onChange={(e) => setProdFormCategoryId(e.target.value)}
                      className="w-full text-slate-800 bg-slate-50 border-2 border-slate-200 focus:bg-white focus:ring-2 focus:ring-orange-600/20 focus:border-orange-600 rounded-sm px-4 py-2 text-sm focus:outline-none font-bold font-mono"
                    >
                      <option value="" disabled>Select category...</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-500 font-mono block mb-1">Manufacturer/Brand Index</label>
                    <input
                      type="text"
                      value={prodFormBrand}
                      onChange={(e) => setProdFormBrand(e.target.value)}
                      className="w-full text-slate-800 bg-slate-50 border-2 border-slate-200 focus:bg-white focus:ring-2 focus:ring-orange-600/20 focus:border-orange-600 rounded-sm px-4 py-2 text-sm focus:outline-none font-bold"
                      placeholder="e.g. ACC, UltraTech, Tata Steel, JSW"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-xs font-bold uppercase tracking-wider text-slate-500 font-mono block mb-1">Trading Unit *</label>
                      <select
                        required
                        value={prodFormUnit}
                        onChange={(e) => setProdFormUnit(e.target.value)}
                        className="w-full text-slate-800 bg-slate-50 border-2 border-slate-200 focus:bg-white focus:ring-2 focus:ring-orange-600/20 focus:border-orange-600 rounded-sm px-4 py-2 text-sm focus:outline-none font-bold"
                      >
                        <option value="Bag">Bag (Cement)</option>
                        <option value="Piece">Piece (Bars/Bricks)</option>
                        <option value="Ton">Ton (Steel/Sand)</option>
                        <option value="Bundle">Bundle (Pipes)</option>
                        <option value="Kg">Kg (Hardware)</option>
                        <option value="Litre">Litre (Paints)</option>
                        <option value="SqFt">SqFt (Roofing)</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-xs font-bold uppercase tracking-wider text-slate-500 font-mono block mb-1">Price Rate (₹) *</label>
                      <input
                        type="number"
                        required
                        min="0"
                        step="any"
                        value={prodFormPrice}
                        onChange={(e) => setProdFormPrice(e.target.value === "" ? "" : Number(e.target.value))}
                        className="w-full text-slate-800 bg-slate-50 border-2 border-slate-200 focus:bg-white focus:ring-2 focus:ring-orange-600/20 focus:border-orange-600 rounded-sm px-4 py-2 text-sm focus:outline-none font-black font-mono"
                        placeholder="420"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500 font-mono block mb-1">Detailed Technical Specifications</label>
                  <textarea
                    rows={2}
                    value={prodFormDescription}
                    onChange={(e) => setProdFormDescription(e.target.value)}
                    className="w-full text-slate-800 bg-slate-50 border-2 border-slate-200 focus:bg-white focus:ring-2 focus:ring-orange-600/20 focus:border-orange-600 rounded-sm px-4 py-2 text-sm focus:outline-none"
                    placeholder="Enter concrete parameters, chemical configurations, strength parameters, load classifications..."
                  />
                </div>

                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500 font-mono block mb-1">Product Core Image</label>
                  <div className="grid grid-cols-1 gap-3">
                    {/* Thumbnail previews */}
                    {prodImagePreview && (
                      <div className="relative h-28 w-full rounded-sm overflow-hidden border-2 border-slate-200 bg-slate-100">
                        <img src={prodImagePreview} alt="Preview" className="object-cover w-full h-full" />
                        <button 
                          type="button" 
                          onClick={() => { setProdFormImage(""); setProdImagePreview(""); }} 
                          className="absolute top-2 right-2 bg-slate-900/85 hover:bg-slate-950 text-white p-1 rounded-sm cursor-pointer"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    )}
                    
                    <div className="flex items-center justify-center border-2 border-dashed border-slate-200 hover:border-orange-400 rounded-sm p-4 transition duration-200 relative hover:bg-slate-50">
                      <input 
                        type="file" 
                        accept="image/*"
                        onChange={(e) => handleFileChange(e, "prod")}
                        className="absolute inset-0 opacity-0 cursor-pointer"
                      />
                      <div className="text-center text-xs text-slate-500 pointer-events-none">
                        <Upload className="h-5 w-5 text-slate-400 mx-auto mb-1.5" />
                        <span className="font-bold text-orange-605 text-orange-600 uppercase tracking-wide">Select Image File</span> or drag here
                        <p className="text-[10px] text-slate-400 font-mono mt-0.5 uppercase">Converted directly to highly optimal Base64 Data URL.</p>
                      </div>
                    </div>

                    <div>
                      <span className="text-[10px] text-slate-400 font-mono text-center block mb-1">OR ENTER ANY PUBLIC CORES IMAGE URL</span>
                      <input
                        type="text"
                        value={prodFormImage && !prodFormImage.startsWith("data:") ? prodFormImage : ""}
                        onChange={(e) => { setProdFormImage(e.target.value); setProdImagePreview(e.target.value); }}
                        className="w-full text-slate-800 bg-slate-50 border-2 border-slate-200 focus:bg-white focus:ring-2 focus:ring-orange-600/20 focus:border-orange-600 rounded-sm px-4 py-1.5 text-xs focus:outline-none"
                        placeholder="https://images.unsplash.com/... or paste image URL"
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-4 flex items-center justify-end gap-3 border-t-2 border-slate-200 shrink-0">
                  <button 
                    type="button" 
                    onClick={() => setProdFormOpen(false)}
                    className="px-4 py-2 text-slate-650 hover:bg-slate-50 font-black text-xs uppercase tracking-wider rounded-sm border-2 border-slate-200 transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    className="px-5 py-2.5 bg-slate-900 hover:bg-black font-black font-mono text-xs uppercase tracking-wider text-white rounded-sm transition cursor-pointer"
                  >
                    Commit Changes
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}

// Minimal visual icon helper
function ChevronRightTiny(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2.5" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
      {...props}
    >
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
}
