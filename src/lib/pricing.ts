/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { supabase } from "./supabase";
import { PricingPlan } from "../types";

export const AVAILABLE_PLAN_FEATURES = [
  "Distribute to 150+ digital streaming platforms",
  "95% royalty split to absolute artist",
  "90% royalty split to absolute artist",
  "80% royalty split to absolute artist",
  "70% royalty split to absolute artist",
  "2-3 days fastest express release",
  "3-5 days expedited release",
  "7 days standard turnaround time",
  "Dedicated WhatsApp, call & email support",
  "Priority WhatsApp, email & call support",
  "Standard support via WhatsApp, call & email",
  "Official Artist Channel (OAC) setup",
  "Spotify and Apple Artists verification",
  "C and P copyright line ownership",
  "Custom record label name branding",
  "YouTube Content ID audio fingerprinting",
  "Professional Dolby Atmos / Spatial Audio checks",
  "Synchronized lyrics text syncing support",
  "Free ISRC and UPC barcode generation",
  "Automated royalty splits with collaborators",
  "Next-gen AI music distribution",
  "Get showcased directly at Wavora events",
  "Real-time workspace dashboard access",
  "Daily streaming trends & revenue analytics",
  "Playlist pitching support to Spotify/Apple editorial"
];

export const DEFAULT_PLANS: PricingPlan[] = [
  // Free Distribution Plan
  {
    id: "free",
    name: "Free Distribution Plan",
    basePrice: 0,
    offerPrice: 0,
    offerLabel: "100% Free",
    period: "forever",
    planType: "free",
    description: "Launch your music to 150+ digital streaming platforms worldwide with 0 upfront cost.",
    popular: false,
    isActive: true,
    features: [
      "Distribute to 150+ digital streaming platforms",
      "70% royalty split to absolute artist",
      "10 days release turnaround",
      "Standard support via WhatsApp, call & email",
      "Free ISRC and UPC barcode generation",
      "Official Artist Channel (OAC) setup"
    ],
    ctaText: "Apply for Free",
    accent: "border-emerald-500/40 hover:border-emerald-500/60 bg-emerald-950/20",
    isCustom: false
  },

  // Annual Subscription Plans
  {
    id: "basic",
    name: "Basic Plan",
    basePrice: 799,
    offerPrice: 399,
    offerLabel: "50% Launch Off",
    period: "year",
    planType: "annual",
    description: "Perfect for bedroom producers and beginners starting their musical journey.",
    popular: false,
    isActive: true,
    features: [
      "Distribute to 150+ digital streaming platforms",
      "80% royalty split to absolute artist",
      "7 days standard turnaround time",
      "Standard support via WhatsApp, call & email",
      "Real-time workspace dashboard access",
      "Official Artist Channel (OAC) setup"
    ],
    ctaText: "Apply for Distribution",
    accent: "border-white/10 hover:border-white/20 bg-neutral-900/40",
    isCustom: false
  },
  {
    id: "pro",
    name: "Pro Artist Plan",
    basePrice: 1499,
    offerPrice: 1199,
    offerLabel: "Recommended",
    period: "year",
    planType: "annual",
    description: "Built for growing artists ready to scale and understand their audience.",
    popular: true,
    isActive: true,
    features: [
      "Distribute to 150+ digital streaming platforms",
      "90% royalty split to absolute artist",
      "3-5 days expedited release",
      "Priority WhatsApp, email & call support",
      "Official Artist Channel (OAC) setup",
      "Spotify and Apple Artists verification",
      "C and P copyright line ownership"
    ],
    ctaText: "Apply for Distribution",
    accent: "border-purple-500/40 hover:border-purple-500/60 bg-purple-950/20",
    isCustom: false
  },
  {
    id: "elite",
    name: "Elite Label Plan",
    basePrice: 2499,
    offerPrice: 1999,
    offerLabel: "Best Value",
    period: "year",
    planType: "annual",
    description: "The ultimate toolkit for serious professional artists and indie labels.",
    popular: false,
    isActive: true,
    features: [
      "Distribute to 150+ digital streaming platforms",
      "95% royalty split to absolute artist",
      "2-3 days fastest express release",
      "Dedicated WhatsApp, call & email support",
      "Get showcased directly at Wavora events",
      "Spotify and Apple Artists verification",
      "Official Artist Channel (OAC) setup",
      "Next-gen AI music distribution",
      "Custom record label name branding",
      "C and P copyright line ownership"
    ],
    ctaText: "Apply for Distribution",
    accent: "border-cyan-500/30 hover:border-cyan-500/50 bg-cyan-950/15",
    isCustom: false
  },

  // Single Track Release Plans
  {
    id: "single-basic",
    name: "Basic Single",
    basePrice: 49,
    offerPrice: 19,
    offerLabel: "Early Bird",
    period: "one-time release",
    planType: "single",
    description: "Launch a single track directly to top platforms. Standard validation & 80% split.",
    popular: false,
    isActive: true,
    features: [
      "Distribute to 150+ digital streaming platforms",
      "80% royalty split to absolute artist",
      "7 days standard turnaround time",
      "Standard support via WhatsApp, call & email",
      "Free ISRC and UPC barcode generation"
    ],
    ctaText: "Launch Single Track",
    accent: "border-white/10 hover:border-white/20 bg-neutral-900/40",
    isCustom: false
  },
  {
    id: "single-pro",
    name: "Pro Single",
    basePrice: 99,
    offerPrice: 39,
    offerLabel: "Most Popular",
    period: "one-time release",
    planType: "single",
    description: "Expedited single track launch with synced lyrics metadata and 90% artist split.",
    popular: true,
    isActive: true,
    features: [
      "Distribute to 150+ digital streaming platforms",
      "90% royalty split to absolute artist",
      "3-5 days expedited release",
      "Synchronized lyrics text syncing support",
      "Priority WhatsApp, email & call support"
    ],
    ctaText: "Launch Single Track",
    accent: "border-purple-500/40 hover:border-purple-500/60 bg-purple-950/20",
    isCustom: false
  },
  {
    id: "single-elite",
    name: "Elite Single",
    basePrice: 149,
    offerPrice: 79,
    offerLabel: "Elite Check",
    period: "one-time release",
    planType: "single",
    description: "Direct elite launch featuring custom record label branding and Atmos validation.",
    popular: false,
    isActive: true,
    features: [
      "Distribute to 150+ digital streaming platforms",
      "95% royalty split to absolute artist",
      "2-3 days fastest express release",
      "YouTube Content ID audio fingerprinting",
      "Professional Dolby Atmos / Spatial Audio checks",
      "Custom record label name branding"
    ],
    ctaText: "Launch Single Track",
    accent: "border-cyan-500/30 hover:border-cyan-500/50 bg-cyan-950/15",
    isCustom: false
  }
];

export const BASE_PRICES: Record<string, { annual: number; oneTime: number }> = {
  free: { annual: 0, oneTime: 0 },
  basic: { annual: 799, oneTime: 49 },
  pro: { annual: 1499, oneTime: 99 },
  elite: { annual: 2499, oneTime: 149 }
};

export interface PlanOffer {
  planId: string;
  annualOfferPrice: number | null;
  oneTimeOfferPrice: number | null;
  offerLabel: string;
}

// Feature checklist management
export function getStoredFeatures(): string[] {
  const stored = localStorage.getItem("wavora_plan_features");
  if (!stored) {
    localStorage.setItem("wavora_plan_features", JSON.stringify(AVAILABLE_PLAN_FEATURES));
    return AVAILABLE_PLAN_FEATURES;
  }
  try {
    const parsed = JSON.parse(stored);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
  } catch {}
  return AVAILABLE_PLAN_FEATURES;
}

export function saveStoredFeatures(features: string[]) {
  localStorage.setItem("wavora_plan_features", JSON.stringify(features));
  window.dispatchEvent(new Event("wavora_features_updated"));
}

export function addFeatureToChecklist(feature: string): string[] {
  const trimmed = feature.trim();
  if (!trimmed) return getStoredFeatures();
  const current = getStoredFeatures();
  if (!current.includes(trimmed)) {
    const updated = [trimmed, ...current];
    saveStoredFeatures(updated);
    return updated;
  }
  return current;
}

export function removeFeatureFromChecklist(feature: string): string[] {
  const current = getStoredFeatures();
  const updated = current.filter(f => f !== feature);
  saveStoredFeatures(updated);
  return updated;
}

// 1. Get all stored plans
export function getStoredPlans(): PricingPlan[] {
  const stored = localStorage.getItem("wavora_custom_plans");
  if (!stored) {
    const seeded = DEFAULT_PLANS.map((p, idx) => ({ ...p, sortOrder: p.sortOrder ?? idx }));
    localStorage.setItem("wavora_custom_plans", JSON.stringify(seeded));
    return seeded;
  }
  try {
    const parsed: PricingPlan[] = JSON.parse(stored);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return DEFAULT_PLANS;
    }
    
    // Ensure the free plan exists in custom plans if missing
    let result = parsed.map((p, idx) => ({
      ...p,
      isActive: p.isActive !== false, // defaults to true if undefined
      sortOrder: p.sortOrder !== undefined ? Number(p.sortOrder) : idx
    }));

    if (!result.some(p => p.id === "free")) {
      const freePlanDefault = DEFAULT_PLANS.find(p => p.id === "free");
      if (freePlanDefault) {
        const fullFreePlan = {
          ...freePlanDefault,
          isActive: freePlanDefault.isActive !== false,
          sortOrder: freePlanDefault.sortOrder ?? 0,
        };
        result = [fullFreePlan, ...result];
        localStorage.setItem("wavora_custom_plans", JSON.stringify(result));
      }
    }

    // Sort by sortOrder asc
    result.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

    return result;
  } catch (err) {
    return DEFAULT_PLANS;
  }
}

// 1.1 Get active public plans (for customer storefront and checkout modals)
export function getActivePlans(): PricingPlan[] {
  return getStoredPlans()
    .filter(p => p.isActive !== false)
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
}

// Reorder plans in sequence
export function movePlanOrder(planId: string, direction: "up" | "down"): PricingPlan[] {
  const plans = getStoredPlans();
  const index = plans.findIndex(p => p.id === planId);
  if (index === -1) return plans;

  if (direction === "up" && index > 0) {
    const temp = plans[index];
    plans[index] = plans[index - 1];
    plans[index - 1] = temp;
  } else if (direction === "down" && index < plans.length - 1) {
    const temp = plans[index];
    plans[index] = plans[index + 1];
    plans[index + 1] = temp;
  }

  // Update sortOrder for each plan
  const reordered = plans.map((p, idx) => ({
    ...p,
    sortOrder: idx
  }));

  saveStoredPlans(reordered);
  return reordered;
}

// 2. Save stored plans
export function saveStoredPlans(plans: PricingPlan[]) {
  localStorage.setItem("wavora_custom_plans", JSON.stringify(plans));
  window.dispatchEvent(new Event("wavora_plans_updated"));
  window.dispatchEvent(new Event("wavora_offers_updated"));
  syncPlansToSupabase(plans);
}

// 3. Add or update a plan
export function saveOrUpdatePlan(plan: PricingPlan): { success: boolean; message: string } {
  const plans = getStoredPlans();
  const index = plans.findIndex(p => p.id === plan.id);
  
  const sanitizedPlan = {
    ...plan,
    isActive: plan.isActive !== false
  };

  if (index >= 0) {
    plans[index] = { ...plans[index], ...sanitizedPlan };
  } else {
    plans.push(sanitizedPlan);
  }
  
  saveStoredPlans(plans);
  return { success: true, message: `Plan "${plan.name}" saved successfully.` };
}

// 3.1 Toggle plan active/inactive status
export function togglePlanActive(planId: string): { success: boolean; isActive: boolean; message: string } {
  const plans = getStoredPlans();
  const index = plans.findIndex(p => p.id === planId);
  if (index === -1) {
    return { success: false, isActive: false, message: "Plan not found." };
  }
  const nextStatus = !(plans[index].isActive !== false);
  plans[index] = {
    ...plans[index],
    isActive: nextStatus
  };
  saveStoredPlans(plans);
  return { 
    success: true, 
    isActive: nextStatus, 
    message: nextStatus ? `Plan "${plans[index].name}" is now active.` : `Plan "${plans[index].name}" is now inactive (hidden from public view).` 
  };
}

// 4. Delete a plan
export function deletePlan(planId: string): { success: boolean; message: string } {
  const plans = getStoredPlans();
  const updated = plans.filter(p => p.id !== planId);
  saveStoredPlans(updated);
  return { success: true, message: "Plan removed successfully." };
}

// 5. Reset all plans back to defaults
export function resetPlansToDefault() {
  localStorage.setItem("wavora_custom_plans", JSON.stringify(DEFAULT_PLANS));
  window.dispatchEvent(new Event("wavora_plans_updated"));
  window.dispatchEvent(new Event("wavora_offers_updated"));
  syncPlansToSupabase(DEFAULT_PLANS);
}

// Legacy helper for offers
export function getStoredOffers(): Record<string, PlanOffer> {
  const plans = getStoredPlans();
  const offersMap: Record<string, PlanOffer> = {};

  plans.forEach(plan => {
    const isSingle = plan.planType === "single" || plan.id.startsWith("single-");
    const planKey = plan.id.replace("single-", "");
    
    if (!offersMap[planKey]) {
      offersMap[planKey] = {
        planId: planKey,
        annualOfferPrice: null,
        oneTimeOfferPrice: null,
        offerLabel: ""
      };
    }

    if (isSingle) {
      offersMap[planKey].oneTimeOfferPrice = plan.offerPrice || null;
      if (plan.offerLabel) offersMap[planKey].offerLabel = plan.offerLabel;
    } else {
      offersMap[planKey].annualOfferPrice = plan.offerPrice || null;
      if (plan.offerLabel) offersMap[planKey].offerLabel = plan.offerLabel;
    }
  });

  return offersMap;
}

// Sync plans from Supabase
export async function syncOffersFromSupabase() {
  try {
    let { data: planData, error: planError } = await supabase.from("distribution_plans").select("*");
    if (planError || !planData || planData.length === 0) {
      const fallback = await supabase.from("custom_plans").select("*");
      if (fallback.data && fallback.data.length > 0) {
        planData = fallback.data;
        planError = fallback.error;
      }
    }
    
    if (!planError && planData && planData.length > 0) {
      const mapped: PricingPlan[] = planData.map((row: any, idx: number) => ({
        id: row.id,
        name: row.name,
        basePrice: Number(row.base_price || 0),
        offerPrice: row.offer_price !== null && row.offer_price !== undefined ? Number(row.offer_price) : null,
        offerLabel: row.offer_label || "",
        period: row.period || (row.plan_type === "single" ? "one-time release" : "year"),
        planType: row.plan_type || "annual",
        description: row.description || "",
        popular: Boolean(row.popular),
        isActive: row.is_active !== false,
        sortOrder: row.sort_order !== undefined && row.sort_order !== null ? Number(row.sort_order) : idx,
        features: Array.isArray(row.features) ? row.features : (typeof row.features === "string" ? JSON.parse(row.features) : []),
        ctaText: row.cta_text || (row.plan_type === "single" ? "Launch Single Track" : "Apply for Distribution"),
        accent: row.accent || "",
        isCustom: Boolean(row.is_custom)
      }));

      mapped.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

      localStorage.setItem("wavora_custom_plans", JSON.stringify(mapped));
      window.dispatchEvent(new Event("wavora_plans_updated"));
      window.dispatchEvent(new Event("wavora_offers_updated"));
      return;
    }
  } catch (err) {
    console.warn("Could not retrieve custom plans from Supabase:", err);
  }
}

// Sync plans to Supabase table
async function syncPlansToSupabase(plans: PricingPlan[]) {
  try {
    const rows = plans.map((p, idx) => ({
      id: p.id,
      name: p.name,
      base_price: p.basePrice,
      offer_price: p.offerPrice,
      offer_label: p.offerLabel,
      period: p.period,
      plan_type: p.planType,
      description: p.description,
      popular: p.popular,
      is_active: p.isActive !== false,
      sort_order: p.sortOrder !== undefined ? p.sortOrder : idx,
      features: p.features,
      cta_text: p.ctaText,
      accent: p.accent,
      is_custom: p.isCustom ?? false,
      updated_at: new Date().toISOString()
    }));

    const { error: err1 } = await supabase.from("distribution_plans").upsert(rows);
    if (err1) {
      await supabase.from("custom_plans").upsert(rows);
    }
  } catch (err) {
    console.warn("Failed to synchronize plans to Supabase:", err);
  }
}

// Save stored offers helper
export async function saveStoredOffers(offers: Record<string, PlanOffer>) {
  const plans = getStoredPlans();
  const updatedPlans = plans.map(p => {
    const planKey = p.id.replace("single-", "");
    const offer = offers[planKey];
    if (offer) {
      const isSingle = p.planType === "single" || p.id.startsWith("single-");
      return {
        ...p,
        offerPrice: isSingle ? offer.oneTimeOfferPrice : offer.annualOfferPrice,
        offerLabel: offer.offerLabel || p.offerLabel
      };
    }
    return p;
  });

  saveStoredPlans(updatedPlans);
}

// Compute active prices for display
export function getPlanPriceDetails(planId: string, _isAnnual?: boolean, isOneTime: boolean = false) {
  const plans = getStoredPlans();
  
  // Find matching plan by exact ID or prefixed ID
  let match: PricingPlan | undefined;
  if (isOneTime) {
    match = plans.find(p => p.id === `single-${planId}`) || plans.find(p => p.id === planId && p.planType === 'single');
  }
  if (!match) {
    match = plans.find(p => p.id === planId);
  }
  if (!match && isOneTime) {
    match = plans.find(p => p.id === `single-${planId}`);
  }
  if (!match) {
    match = plans.find(p => p.id.includes(planId));
  }
  
  if (match) {
    const basePrice = match.basePrice;
    const hasOffer = match.offerPrice !== null && match.offerPrice !== undefined && match.offerPrice > 0 && match.offerPrice < basePrice;
    const finalPrice = hasOffer ? Number(match.offerPrice) : basePrice;
    const discountPercent = hasOffer ? Math.round(((basePrice - finalPrice) / basePrice) * 100) : 0;
    
    return {
      basePrice,
      finalPrice,
      hasOffer,
      offerPrice: match.offerPrice,
      discountPercent,
      offerLabel: (hasOffer && match.offerLabel) ? match.offerLabel : "",
      period: match.period
    };
  }

  // Fallback
  const base = BASE_PRICES[planId] || BASE_PRICES["pro"];
  const basePrice = isOneTime ? base.oneTime : base.annual;
  
  return {
    basePrice,
    finalPrice: basePrice,
    hasOffer: false,
    offerPrice: null,
    discountPercent: 0,
    offerLabel: "",
    period: isOneTime ? "one-time release" : "year"
  };
}

