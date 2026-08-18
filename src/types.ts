/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface PricingPlan {
  id: string;
  name: string;
  price?: string;
  basePrice: number;
  offerPrice?: number | null;
  offerLabel?: string;
  period: string; // e.g. "year", "one-time release", "forever"
  planType: "annual" | "single" | "free";
  description: string;
  popular: boolean;
  features: string[];
  ctaText: string;
  accent?: string;
  isCustom?: boolean;
  isActive?: boolean;
  sortOrder?: number;
}

export interface FeatureComparison {
  featureName: string;
  basic: boolean | string;
  pro: boolean | string;
  elite: boolean | string;
  category: string;
}

export interface WellnessResource {
  title: string;
  description: string;
  category: "Mental Health" | "Work-Life Balance" | "Physical Wellness" | "Community";
  readTime: string;
  externalLink: string;
}

export interface MasteringPreset {
  id: string;
  name: string;
  description: string;
  eqFocus: string;
  loudnessTarget: string;
}
