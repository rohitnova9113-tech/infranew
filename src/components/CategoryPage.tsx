import React, { useEffect, useState } from "react";
import { Category, Product, Settings as ContactSettings } from "../types.js";
import { 
  Phone, 
  MessageSquare, 
  ChevronRight, 
  MapPin, 
  Clock, 
  ArrowLeft, 
  Info, 
  CheckCircle, 
  ChevronDown, 
  ChevronUp,
  Tag,
  Truck,
  ShieldCheck,
  Building2
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export interface CategoryPageProps {
  category: Category;
  cityName: string;
  allCategories: Category[];
  products: Product[];
  settings: ContactSettings;
  onNavigateHome: () => void;
  onNavigateCategory: (categoryName: string, city: string) => void;
  onSelectProduct: (product: Product) => void;
  getCallUrl: () => string;
  getWhatsAppProductUrl: (prod: Product) => string;
}

const getSlug = (text: string) => {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
};

export default function CategoryPage({
  category,
  cityName,
  allCategories,
  products,
  settings,
  onNavigateHome,
  onNavigateCategory,
  onSelectProduct,
  getCallUrl,
  getWhatsAppProductUrl,
}: CategoryPageProps) {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const formattedCity = cityName.charAt(0).toUpperCase() + cityName.slice(1).toLowerCase();
  const categoryName = category.name;

  // Filter products for this specific category
  const categoryProducts = products.filter(
    (p) => p.category_id === category.id
  );

  // Dynamic Brands list
  const uniqueBrands = Array.from(
    new Set(categoryProducts.map((p) => p.brand).filter(Boolean))
  );

  // SEO & Structured Data Injection
  useEffect(() => {
    const pageTitle = `${categoryName} in ${formattedCity} | Latest ${categoryName} Prices | InfraDirect`;
    document.title = pageTitle;
    
    const brandList = uniqueBrands.slice(0, 5).join(", ");
    const brandsText = brandList 
      ? `Compare ${brandList} and other major brands.` 
      : "Compare ACC, UltraTech, Dalmia, Ambuja, Tata Tiscon, JSW, Supreme, and other leading brands.";
    
    const metaDesc = `Buy ${categoryName} in ${formattedCity} from trusted suppliers on InfraDirect. ${brandsText} Get genuine construction materials delivered directly to your site with daily updated rates.`;
    
    // Update Meta Description
    let metaDescriptionTag = document.querySelector('meta[name="description"]');
    if (!metaDescriptionTag) {
      metaDescriptionTag = document.createElement("meta");
      metaDescriptionTag.setAttribute("name", "description");
      document.head.appendChild(metaDescriptionTag);
    }
    metaDescriptionTag.setAttribute("content", metaDesc);
    
    // Update Canonical URL
    const canonicalUrl = `${window.location.origin}/${getSlug(categoryName)}/${getSlug(formattedCity)}`;
    let canonicalLink = document.querySelector('link[rel="canonical"]');
    if (!canonicalLink) {
      canonicalLink = document.createElement("link");
      canonicalLink.setAttribute("rel", "canonical");
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.setAttribute("href", canonicalUrl);

    // Update Open Graph (OG) tags
    const updateMetaTag = (attr: string, attrVal: string, contentVal: string) => {
      let tag = document.querySelector(`meta[${attr}="${attrVal}"]`);
      if (!tag) {
        tag = document.createElement("meta");
        tag.setAttribute(attr, attrVal);
        document.head.appendChild(tag);
      }
      tag.setAttribute("content", contentVal);
    };

    updateMetaTag("property", "og:title", pageTitle);
    updateMetaTag("property", "og:description", metaDesc);
    updateMetaTag("property", "og:url", canonicalUrl);
    updateMetaTag("property", "og:image", category.image || "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?w=1200");
    updateMetaTag("name", "twitter:card", "summary_large_image");
    updateMetaTag("name", "twitter:title", pageTitle);
    updateMetaTag("name", "twitter:description", metaDesc);

    // Inject JSON-LD Schema.org Structured Data
    const existingScript = document.getElementById("jsonld-schema");
    if (existingScript) {
      existingScript.remove();
    }

    const offers = categoryProducts.map((p) => ({
      "@type": "Offer",
      "name": p.name,
      "price": p.price,
      "priceCurrency": "INR",
      "itemCondition": "https://schema.org/NewCondition",
      "availability": "https://schema.org/InStock",
      "url": canonicalUrl,
    }));

    const jsonLd = {
      "@context": "https://schema.org",
      "@type": "Product",
      "name": `${categoryName} in ${formattedCity}`,
      "description": metaDesc,
      "image": category.image,
      "brand": {
        "@type": "Brand",
        "name": brandList || "Multiple Premium Brands",
      },
      "offers": categoryProducts.length > 0 ? {
        "@type": "AggregateOffer",
        "highPrice": Math.max(...categoryProducts.map((p) => p.price)),
        "lowPrice": Math.min(...categoryProducts.map((p) => p.price)),
        "priceCurrency": "INR",
        "offerCount": categoryProducts.length,
        "offers": offers,
      } : undefined,
    };

    const script = document.createElement("script");
    script.id = "jsonld-schema";
    script.type = "application/ld+json";
    script.innerHTML = JSON.stringify(jsonLd);
    document.head.appendChild(script);

    // Scroll to top
    window.scrollTo({ top: 0, behavior: "smooth" });

    return () => {
      const scriptToRemove = document.getElementById("jsonld-schema");
      if (scriptToRemove) {
        scriptToRemove.remove();
      }
    };
  }, [category, cityName, products]);

  // Generate category-specific copywriting
  const getCategoryCopy = () => {
    const defaultCopy = {
      intro: `Welcome to the leading marketplace for premium ${categoryName} in ${formattedCity}, Bihar. At InfraDirect, we deliver high-quality, genuine ${categoryName} directly from trusted manufacturers to your site, completely bypassing dealers and wholesale markup costs. Get real-time updates and direct billing options.`,
      specs: [
        { label: "Material Standard", value: "IS Standard Certified" },
        { label: "Minimum Order Size", value: "Direct mixed load/Truckload available" },
        { label: "Delivery", value: `On-site drop-off within ${formattedCity} and nearby regions` },
        { label: "Rates", value: "Wholesale direct prices, updated daily" }
      ],
      faqs: [
        {
          q: `How is the price of ${categoryName} in ${formattedCity} calculated?`,
          a: `Prices are updated on a daily basis depending on factory gate prices, fuel rates, and raw material logistics. We publish direct trade prices for ${categoryName} in ${formattedCity} to prevent dealer commissions and overcharging.`
        },
        {
          q: `Can I request a custom brand or bulk quote for ${categoryName}?`,
          a: `Yes! InfraDirect operates as a comprehensive builder's trade catalog. We can supply all major brands. Reach out to our Sales Office at ${settings.phone} for personalized commercial rates on bulk mixed truckloads.`
        },
        {
          q: `Does InfraDirect deliver to areas around ${formattedCity}?`,
          a: `Absolutely. We coordinate efficient direct delivery of ${categoryName} to sites across ${formattedCity} and surrounding districts in Bihar including Lakhisarai, Munger, Nawada, Gidhaur, Sono, and adjoining blocks.`
        }
      ]
    };

    const lowerName = categoryName.toLowerCase();
    if (lowerName.includes("cement")) {
      return {
        intro: `Get the absolute lowest factory-direct rates for construction Cement in ${formattedCity}. We supply PPC (Portland Pozzolana Cement) and OPC (Ordinary Portland Cement) Grades directly from factory silos of UltraTech, ACC, Dalmia, Ambuja, and Lafarge straight to your construction yard in ${formattedCity}.`,
        specs: [
          { label: "Grades Available", value: "OPC 53 Grade, PPC (Flyash-based)" },
          { label: "Minimum Order", value: "50 Bags (Mixed loads allowed)" },
          { label: "Standard Packing", value: "50 Kg moisture-proof laminated bags" },
          { label: "Certifications", value: "IS 1489 (Part 1) and IS 12269 certified original stock" }
        ],
        faqs: [
          {
            q: `What is the difference between PPC and OPC cement sold in ${formattedCity}?`,
            a: `OPC (Ordinary Portland Cement) 53 Grade develops high early strength and is excellent for structural columns, beams, and slabs. PPC (Portland Pozzolana Cement) cures cooler, is highly resistant to chemical erosion, and is perfect for brickwork masonry, plastering, and general foundations.`
          },
          {
            q: `How can I verify the freshness of cement delivered to my site?`,
            a: `Every bag delivered has the weekly batch manufacturing code printed on its side. For structural integrity, it is recommended to use cement within 90 days of its packing date. InfraDirect guarantees fresh factory stock direct from primary depots.`
          },
          {
            q: `Do cement prices fluctuate often in ${formattedCity}?`,
            a: `Yes, cement prices fluctuate weekly based on manufacturing costs, coal rates, seasonal demand, and Bihar transport logistics. Check our dynamic rate list on this page or Call Sales Support for today's exact quote.`
          }
        ]
      };
    } else if (lowerName.includes("tmt") || lowerName.includes("bar") || lowerName.includes("steel")) {
      return {
        intro: `Secure superior structural integrity with high-strength Fe 550D TMT Steel Bars in ${formattedCity}, Bihar. Sourced directly from manufacturers such as Tata Tiscon, Jindal Panther, JSW Neosteel, Sail, and Balmukund. Safe-grade materials designed for durable high-rise and residential concrete reinforcing.`,
        specs: [
          { label: "Steel Grades", value: "Fe 500D, Fe 550D, Fe 600" },
          { label: "Standard Sizes", value: "8mm, 10mm, 12mm, 16mm, 20mm, 25mm" },
          { label: "Properties", value: "High seismic resistance, excellent weldability, anti-corrosive" },
          { label: "Certification", value: "Original company test certificates provided with every load" }
        ],
        faqs: [
          {
            q: `Why is Fe 550D grade TMT bar highly recommended for home builders in ${formattedCity}?`,
            a: `Fe 550D grade steel offers an ideal blend of high tensile strength and high ductility ('D' denotes high ductility). This combination is crucial for seismic-active zones in Bihar, allowing the steel rebars to bend and absorb energy without breaking during structural shifts.`
          },
          {
            q: `How is TMT steel pricing handled in the market?`,
            a: `TMT steel is traded either by weight (Metric Tons/Quintals) or by individual piece lengths (standard 12-meter lengths). Sizing and bundles are configured according to bar diameters. Contact us with your bar requirements for a complete quote.`
          },
          {
            q: `How do I prevent on-site rust on TMT steel?`,
            a: `It is highly recommended to store steel bars on elevated wooden planks covered with water-resistant tarpaulins. Minor surface rusting is normal, but heavy scaling should be avoided before pouring concrete.`
          }
        ]
      };
    } else if (lowerName.includes("paint")) {
      return {
        intro: `Premium decorative and protective paint supplies in ${formattedCity}. Source beautiful colors and long-lasting protective finishes from official depots of Asian Paints, Berger Paints, and Dulux directly. Ideal for waterproofing, weather-proofing, interior plastic emulsions, and metal primers.`,
        specs: [
          { label: "Types", value: "Interior Emulsion, Exterior Damp-Proof, Wall Primers, Putty" },
          { label: "Key Brands", value: "Asian Paints Apex Ultima, Berger WeatherCoat, Dulux Velvet" },
          { label: "Finishes", value: "Matte, Sheen, Satin, Gloss" },
          { label: "Packaging", value: "1L, 4L, 10L, 20L retail & commercial buckets" }
        ],
        faqs: [
          {
            q: `Which paint is best suited for exterior walls in Bihar's climate?`,
            a: `Exterior weather protection emulsions like Asian Paints Apex Ultima or Berger WeatherCoat are formulated with high acrylic silicone binders. They provide excellent UV resistance, anti-algal shielding, and elastomeric waterproofing to withstand heavy monsoon rainfall.`
          },
          {
            q: `Should I apply a primer before painting?`,
            a: `Yes! Wall primers seal porous plaster surfaces, improve topcoat adhesion, and ensure uniform color spread. This prevents color patchiness and dramatically increases the lifespan of your interior and exterior paint coats.`
          }
        ]
      };
    } else if (lowerName.includes("pipe") || lowerName.includes("plumb")) {
      return {
        intro: `High-durability PVC, CPVC, and SWR piping systems in ${formattedCity}. Perfect for residential water plumbing, underground drainage, and heavy agricultural borewell systems. Original, pressure-tested piping directly from Supreme, Ashirvad, Astral, and Finolex.`,
        specs: [
          { label: "Pipe Standard", value: "ASTM D1785, Schedule 40 & 80 CPVC, SWR drainage" },
          { label: "Diameters", value: "0.5 inch to 6 inches, custom commercial specs" },
          { label: "Key Features", value: "Lead-free, non-toxic, chemical resistant, high fluid velocity" },
          { label: "Fittings", value: "Full inventory of elbows, tees, couplers, and solvent cements" }
        ],
        faqs: [
          {
            q: `What is the ideal pipe type for hot and cold drinking water distribution?`,
            a: `CPVC (Chlorinated Polyvinyl Chloride) pipes are highly recommended for hot and cold potable water. They do not leach chemicals, are scale-resistant, and withstand high temperatures up to 93°C, unlike standard PVC pipes.`
          },
          {
            q: `What is the standard lifespan of Supreme/Ashirvad pipes?`,
            a: `Premium lead-free CPVC and PVC pipes are designed to last for over 50 years under standard operating water pressures. They do not rust or corrode over time.`
          }
        ]
      };
    }
    return defaultCopy;
  };

  const copyData = getCategoryCopy();

  return (
    <div className="flex-1 bg-slate-50 flex flex-col font-sans text-slate-800">
      
      {/* BREADCRUMBS & NAVIGATION RAIL */}
      <section className="bg-slate-900 text-slate-400 py-3 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between text-xs font-mono tracking-wider">
          <div className="flex items-center gap-1.5 overflow-x-auto whitespace-nowrap">
            <button 
              onClick={onNavigateHome}
              className="hover:text-white uppercase transition-colors"
            >
              Home
            </button>
            <ChevronRight className="h-3 w-3 shrink-0" />
            <span className="uppercase">Bihar</span>
            <ChevronRight className="h-3 w-3 shrink-0" />
            <span className="text-orange-400 font-bold uppercase">{formattedCity}</span>
            <ChevronRight className="h-3 w-3 shrink-0" />
            <span className="text-white font-bold uppercase">{categoryName}</span>
          </div>

          <button 
            onClick={onNavigateHome}
            className="hidden sm:flex items-center gap-1.5 text-slate-300 hover:text-white text-[11px] font-bold uppercase transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back To Home
          </button>
        </div>
      </section>

      {/* CATEGORY HERO BANNER */}
      <section className="relative overflow-hidden bg-slate-950 py-12 sm:py-16 text-white border-b-4 border-orange-600">
        <div className="absolute inset-0 z-0 opacity-15">
          <img 
            src={category.image} 
            alt={categoryName}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover filter blur-xs"
            onError={(e) => {
              e.currentTarget.src = "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?w=1200";
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 to-slate-900"></div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-left">
          <span className="inline-flex items-center gap-1.5 bg-orange-600/20 text-orange-400 font-mono text-[10px] uppercase tracking-widest font-extrabold py-1 px-3 rounded-sm mb-4 border border-orange-600/20">
            <span className="w-1.5 h-1.5 rounded-full bg-orange-500 inline-block"></span>
            Direct Wholesale Rates
          </span>

          {/* H1 Heading */}
          <h1 className="font-display font-black text-3xl sm:text-4xl lg:text-5xl tracking-tighter leading-none uppercase text-white">
            {categoryName} in <span className="text-orange-600">{formattedCity}</span>
          </h1>

          <p className="mt-4 text-xs sm:text-sm text-slate-300 max-w-3xl leading-relaxed uppercase tracking-wider font-bold">
            {copyData.intro}
          </p>

          <div className="mt-8 flex flex-wrap gap-4 items-center">
            <a
              href={getCallUrl()}
              className="flex items-center gap-2 bg-white text-slate-950 hover:bg-orange-600 hover:text-white font-black text-xs uppercase tracking-wider px-5 py-3.5 rounded-sm transition-all shadow-lg"
            >
              <Phone className="h-4 w-4" />
              <span>Call Sales Office</span>
            </a>
            <a
              href={`https://wa.me/${settings.whatsapp}?text=${encodeURIComponent(`Hello, I'm checking daily wholesale prices for ${categoryName} in ${formattedCity}.`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white font-bold text-xs uppercase tracking-wider px-5 py-3.5 rounded-sm transition-all shadow-lg"
            >
              <MessageSquare className="h-4 w-4" />
              <span>WhatsApp Inquiry</span>
            </a>
          </div>
        </div>
      </section>

      {/* DETAILED SPECIFICATION METRICS BLOCK */}
      <section className="bg-white py-8 border-b-2 border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {copyData.specs.map((spec, i) => (
              <div key={i} className="bg-slate-50 p-4 border border-slate-200 rounded-sm text-left">
                <span className="text-[10px] font-mono uppercase text-slate-400 font-extrabold block mb-1">
                  {spec.label}
                </span>
                <span className="text-xs sm:text-sm text-slate-900 font-black uppercase">
                  {spec.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CORE DYNAMIC PRODUCT DISPLAY SECTION */}
      <section className="py-12 sm:py-16 bg-slate-100 flex-1">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          {/* H2 Heading */}
          <div className="mb-8 border-b-2 border-slate-200 pb-4 text-left">
            <h2 className="font-display font-black text-xl sm:text-2xl uppercase text-slate-900 tracking-tight">
              Genuine {categoryName} Inventory &amp; Current Rates
            </h2>
            <p className="text-xs font-bold text-orange-600 uppercase tracking-widest mt-1">
              Select any specific material below to open details and generate instant trade offers.
            </p>
          </div>

          {categoryProducts.length === 0 ? (
            <div className="bg-white rounded-sm p-12 text-center max-w-xl mx-auto border-2 border-dashed border-slate-300">
              <Building2 className="h-12 w-12 text-slate-300 mx-auto mb-4" />
              <h3 className="font-display font-black text-lg text-slate-900 uppercase">Updating Stock Rates</h3>
              <p className="text-xs font-bold text-slate-500 mt-2 max-w-sm mx-auto uppercase tracking-wide">
                We are currently updating real-time wholesale pricing list for {categoryName} in {formattedCity}. Please click "WhatsApp Inquiry" or "Call Sales Office" above to get our instant commercial quote!
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {categoryProducts.map((prod) => (
                <div
                  key={prod.id}
                  onClick={() => onSelectProduct(prod)}
                  className="group cursor-pointer bg-white border-2 border-slate-200 hover:border-orange-600 transition-all duration-200 flex flex-col justify-between rounded-sm"
                >
                  <div>
                    <div className="relative h-44 bg-slate-200 overflow-hidden border-b border-slate-200">
                      {/* Image ALT Text Requirement */}
                      <img 
                        src={prod.image} 
                        alt={`${prod.brand} ${prod.name} supplier in ${formattedCity}, Bihar`}
                        referrerPolicy="no-referrer"
                        className="object-cover w-full h-full transform transition duration-500 group-hover:scale-102"
                        onError={(e) => {
                          e.currentTarget.src = "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.0.3";
                        }}
                      />
                      <div className="absolute top-2.5 left-2.5 bg-slate-900/95 px-2.5 py-1 text-[9px] font-mono tracking-wider text-slate-200 uppercase font-black">
                        {prod.brand}
                      </div>
                      <div className="absolute bottom-2.5 right-2.5 bg-orange-600 text-white px-2.5 py-1 text-[10px] font-black uppercase tracking-wider">
                        Per {prod.unit}
                      </div>
                    </div>

                    <div className="p-4 text-left">
                      <span className="text-[9px] uppercase font-mono tracking-widest font-black text-orange-650 block mb-1 text-orange-600">
                        {categoryName}
                      </span>
                      <h3 className="font-display font-extrabold text-base text-slate-900 line-clamp-1 leading-tight group-hover:text-orange-600 transition-colors uppercase">
                        {prod.name}
                      </h3>
                      <p className="text-slate-500 text-xs mt-1.5 line-clamp-2 leading-relaxed">
                        {prod.description}
                      </p>
                    </div>
                  </div>

                  <div className="px-4 pb-4 pt-2.5 bg-slate-50 border-t border-slate-200">
                    <div className="flex items-baseline justify-between mb-3 text-left">
                      <div>
                        <span className="text-[9px] uppercase font-mono tracking-wider text-slate-400 font-extrabold block mb-0.5">Rate Estimate</span>
                        <div className="flex items-baseline gap-1">
                          <span className="font-mono text-xl font-black text-slate-900">
                            ₹{prod.price.toLocaleString()}
                          </span>
                          <span className="text-slate-400 text-[10px] font-mono uppercase">/{prod.unit}</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-[9px] uppercase font-mono tracking-wider text-slate-400 font-extrabold block mb-0.5">Updated</span>
                        <span className="text-slate-500 text-[10px] font-bold flex items-center gap-1">
                          <Clock className="h-3 w-3 inline text-orange-600 animate-pulse" />
                          Today
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 border-t border-slate-200 mt-3 pt-3 gap-2">
                      <button
                        onClick={(e) => { e.stopPropagation(); window.location.href = getCallUrl(); }}
                        className="py-2.5 text-center text-xs font-black uppercase border-2 border-slate-200 text-slate-800 hover:bg-slate-900 hover:text-white hover:border-slate-900 transition-all rounded-sm flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Phone className="h-3.5 w-3.5 text-orange-600" />
                        <span>Call</span>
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

      {/* WHY CHOOSE US TRUST BADGES (REUSABLE MARKETING METRICS) */}
      <section className="bg-white py-12 border-t border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center sm:text-left grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="flex gap-4">
            <div className="bg-orange-50 border border-orange-200 rounded-sm p-3 text-orange-600 h-fit self-start shrink-0">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h4 className="font-display font-black text-slate-900 uppercase text-xs tracking-wider">100% Quality Assurance</h4>
              <p className="text-slate-500 mt-1.5 text-sm leading-relaxed">
                Direct manufacturing yard dispatches guarantee genuine, certified brand stock with complete laboratory test documents.
              </p>
            </div>
          </div>
          <div className="flex gap-4">
            <div className="bg-orange-50 border border-orange-200 rounded-sm p-3 text-orange-600 h-fit self-start shrink-0">
              <Truck className="h-6 w-6" />
            </div>
            <div>
              <h4 className="font-display font-black text-slate-900 uppercase text-xs tracking-wider">Unbeatable Logistics</h4>
              <p className="text-slate-500 mt-1.5 text-sm leading-relaxed">
                Integrated trucks and dumper fleets operating regular delivery lines to sites around {formattedCity} within 24–48 hours.
              </p>
            </div>
          </div>
          <div className="flex gap-4">
            <div className="bg-orange-50 border border-orange-200 rounded-sm p-3 text-orange-600 h-fit self-start shrink-0">
              <Tag className="h-6 w-6" />
            </div>
            <div>
              <h4 className="font-display font-black text-slate-900 uppercase text-xs tracking-wider">Zero Broker Fees</h4>
              <p className="text-slate-500 mt-1.5 text-sm leading-relaxed">
                Direct supply chains. Our listed trade rates reflect direct wholesale options with absolutely no intermediate commissions.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* DYNAMIC FAQ ACCORDION SECTION */}
      <section className="py-12 sm:py-16 bg-slate-50 border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-10">
            <span className="text-[10px] font-mono tracking-widest text-orange-600 font-extrabold uppercase">
              Consumer Support Guide
            </span>
            <h2 className="font-display font-black text-2xl uppercase tracking-tight text-slate-900 mt-1 sm:text-3xl">
              Frequently Asked Questions (FAQ)
            </h2>
            <p className="text-slate-500 text-xs mt-2 uppercase font-bold tracking-wider">
              Essential guidelines for ordering {categoryName} in {formattedCity}
            </p>
          </div>

          <div className="space-y-4">
            {copyData.faqs.map((faq, index) => {
              const isOpen = openFaqIndex === index;
              return (
                <div 
                  key={index} 
                  className="bg-white border-2 border-slate-200 rounded-sm overflow-hidden transition"
                >
                  <button
                    onClick={() => setOpenFaqIndex(isOpen ? null : index)}
                    className="w-full px-5 py-4 flex items-center justify-between text-left hover:bg-slate-50 focus:outline-none"
                  >
                    <span className="font-display font-extrabold text-sm uppercase text-slate-900">
                      {faq.q}
                    </span>
                    {isOpen ? (
                      <ChevronUp className="h-4 w-4 text-orange-600 shrink-0" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-slate-400 shrink-0" />
                    )}
                  </button>
                  <AnimatePresence>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: "auto" }}
                        exit={{ height: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="px-5 pb-5 pt-1 text-xs text-slate-600 leading-relaxed border-t border-slate-100 text-left">
                          {faq.a}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* RELATED CATEGORIES & BRANDS NAVIGATION BLOCK */}
      <section className="py-12 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-left">
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            
            {/* Related Categories */}
            <div>
              <h3 className="font-display font-black text-lg uppercase text-slate-900 tracking-tight mb-4 border-b pb-2 border-slate-100">
                Related Building Material Categories
              </h3>
              <div className="flex flex-wrap gap-2">
                {allCategories
                  .filter((cat) => cat.id !== category.id)
                  .map((cat) => (
                    <button
                      key={cat.id}
                      onClick={() => onNavigateCategory(cat.name, formattedCity)}
                      className="px-4 py-2 border-2 border-slate-200 hover:border-orange-600 text-xs font-mono font-bold uppercase transition rounded-sm bg-slate-50 hover:bg-white text-slate-700"
                    >
                      {cat.name} in {formattedCity}
                    </button>
                  ))}
              </div>
            </div>

            {/* Related/Top Brands list */}
            <div>
              <h3 className="font-display font-black text-lg uppercase text-slate-900 tracking-tight mb-4 border-b pb-2 border-slate-100">
                Leading Brands for {categoryName}
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 font-mono text-[11px] uppercase font-bold text-slate-600">
                {uniqueBrands.length > 0 ? (
                  uniqueBrands.map((brand, i) => (
                    <div key={i} className="flex items-center gap-2 bg-slate-50 border border-slate-200 p-2.5 rounded-sm">
                      <CheckCircle className="h-4 w-4 text-green-600 shrink-0" />
                      <span>{brand}</span>
                    </div>
                  ))
                ) : (
                  <>
                    <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 p-2.5 rounded-sm">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      <span>UltraTech</span>
                    </div>
                    <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 p-2.5 rounded-sm">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      <span>ACC Cement</span>
                    </div>
                    <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 p-2.5 rounded-sm">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      <span>Dalmia Bharat</span>
                    </div>
                    <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 p-2.5 rounded-sm">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      <span>Tata Tiscon</span>
                    </div>
                    <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 p-2.5 rounded-sm">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      <span>JSW Steel</span>
                    </div>
                    <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 p-2.5 rounded-sm">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      <span>Supreme Pipes</span>
                    </div>
                  </>
                )}
              </div>
            </div>

          </div>

        </div>
      </section>

      {/* FOOTER CONTAINER */}
      <footer className="bg-slate-900 text-slate-400 py-12 border-t-2 border-slate-800 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center md:text-left">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6 pb-8 border-b-2 border-slate-800">
            <div>
              <h3 className="font-display font-black text-lg text-white uppercase tracking-tight">
                {settings.business_name} Category Portal
              </h3>
              <p className="text-slate-500 text-xs mt-1.5 uppercase font-bold tracking-wider leading-relaxed">
                Direct wholesale dispatches in {formattedCity} - skip dealer commission commissions.
              </p>
            </div>
            
            <div className="flex items-center gap-4">
              <a href={getCallUrl()} className="text-xs font-black uppercase tracking-wider text-slate-300 hover:text-white flex items-center gap-1 bg-slate-800 border border-slate-700 py-3 px-4 rounded-sm">
                <Phone className="h-3.5 w-3.5 text-orange-500" />
                <span>Call Sales Support</span>
              </a>
              <a href={`https://wa.me/${settings.whatsapp}?text=${encodeURIComponent(`Hello, I'm checking daily rates for ${categoryName} in ${formattedCity}.`)}`} target="_blank" rel="noopener noreferrer" className="text-xs font-black uppercase tracking-wider text-slate-300 hover:text-white flex items-center gap-1 bg-green-600 py-3 px-4 rounded-sm">
                <MessageSquare className="h-3.5 w-3.5" />
                <span>WhatsApp Direct</span>
              </a>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-8 text-xs text-slate-500 font-bold uppercase tracking-wider">
            <p>&copy; {new Date().getFullYear()} {settings.business_name}. Modern Geometric Balance Theme.</p>
            <div className="flex items-center gap-4 font-black">
              <button onClick={onNavigateHome} className="text-slate-400 hover:text-orange-500 flex items-center gap-1.5 transition-colors cursor-pointer">
                <span>View All Materials</span>
              </button>
              <a href="/sitemap.xml" target="_blank" className="hover:text-white flex items-center gap-1">
                <span>Sitemap</span>
              </a>
            </div>
          </div>
        </div>
      </footer>

    </div>
  );
}
