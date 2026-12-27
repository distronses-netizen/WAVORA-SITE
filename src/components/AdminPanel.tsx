/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { 
  ShieldCheck, Search, Users, CheckCircle2, XCircle, Clock, TrendingUp, 
  LogOut, ArrowLeft, Mail, Phone, User, Calendar, CreditCard, Filter, 
  Check, X, Trash2, ArrowUpDown, ArrowUp, ArrowDown, GripVertical, Sparkles, RefreshCw, Send, ShieldAlert,
  ExternalLink, Tag, Edit, Percent, AlertCircle, Music, Layers, Download, Image, Copy, Instagram,
  Plus, CheckSquare, Square, Eye, EyeOff, Sliders, ToggleLeft, ToggleRight, Maximize2, Minimize2, Link2
} from "lucide-react";
import Logo from "./Logo";
import { 
  getStoredOffers, 
  saveStoredOffers, 
  getPlanPriceDetails, 
  BASE_PRICES,
  getStoredPlans,
  saveStoredPlans,
  saveOrUpdatePlan,
  togglePlanActive,
  deletePlan,
  resetPlansToDefault,
  movePlanOrder,
  AVAILABLE_PLAN_FEATURES,
  getStoredFeatures,
  addFeatureToChecklist,
  removeFeatureFromChecklist
} from "../lib/pricing";
import { PricingPlan } from "../types";
import { supabase } from "../lib/supabase";
import {
  SmartLink,
  PRESET_ARTWORKS,
  getSmartLinks,
  getSmartLinksFromSupabase,
  deleteSmartLinkFromSupabase,
  getPublicSmartLinkUrl,
} from "../lib/smartlinks";
import { sanitizeArtworkUrl, sanitizeExternalUrl } from "../lib/smartlinkDetector";

const SUPABASE_SQL_CODE = `-- ==============================================================================
-- WAVORA LIVE COMPLETE SUPABASE SCHEMA (ALL NEW FEATURES & MIGRATIONS)
-- Run this complete script in Supabase Dashboard -> SQL Editor -> New Query
-- ==============================================================================

-- 1. DYNAMIC DISTRIBUTION PLANS CATALOG TABLE
CREATE TABLE IF NOT EXISTS public.distribution_plans (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    base_price DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    offer_price DECIMAL(10, 2),
    offer_label TEXT,
    period TEXT NOT NULL DEFAULT 'year',
    plan_type TEXT NOT NULL DEFAULT 'annual', -- 'annual' or 'single'
    description TEXT,
    popular BOOLEAN DEFAULT false,
    is_active BOOLEAN DEFAULT true,
    features JSONB DEFAULT '[]'::jsonb,
    cta_text TEXT DEFAULT 'Apply for Distribution',
    accent TEXT DEFAULT 'border-white/10 hover:border-white/20 bg-neutral-900/40',
    is_custom BOOLEAN DEFAULT false,
    sort_order INT DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS & Policies for distribution_plans
ALTER TABLE public.distribution_plans ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS wavora_policy_select_plans ON public.distribution_plans;
DROP POLICY IF EXISTS wavora_policy_insert_plans ON public.distribution_plans;
DROP POLICY IF EXISTS wavora_policy_update_plans ON public.distribution_plans;
DROP POLICY IF EXISTS wavora_policy_delete_plans ON public.distribution_plans;

CREATE POLICY wavora_policy_select_plans ON public.distribution_plans FOR SELECT USING (true);
CREATE POLICY wavora_policy_insert_plans ON public.distribution_plans FOR INSERT WITH CHECK (true);
CREATE POLICY wavora_policy_update_plans ON public.distribution_plans FOR UPDATE USING (true);
CREATE POLICY wavora_policy_delete_plans ON public.distribution_plans FOR DELETE USING (true);

-- Seed Initial Default Plans if table is empty
INSERT INTO public.distribution_plans (id, name, base_price, offer_price, offer_label, period, plan_type, description, popular, is_active, features, cta_text, accent, is_custom, sort_order)
VALUES
('basic', 'Basic Plan', 799.00, 399.00, '50% Launch Off', 'year', 'annual', 'Perfect for bedroom producers and beginners starting their musical journey.', false, true, '["Distribute to 150+ digital streaming platforms", "80% royalty split to absolute artist", "7 days standard turnaround time", "Standard support via WhatsApp, call & email", "Real-time workspace dashboard access", "Official Artist Channel (OAC) setup"]'::jsonb, 'Apply for Distribution', 'border-white/10 hover:border-white/20 bg-neutral-900/40', false, 1),
('pro', 'Pro Artist Plan', 1499.00, 1199.00, 'Recommended', 'year', 'annual', 'Built for growing artists ready to scale and understand their audience.', true, true, '["Distribute to 150+ digital streaming platforms", "90% royalty split to absolute artist", "3-5 days expedited release", "Priority WhatsApp, email & call support", "Official Artist Channel (OAC) setup", "Spotify and Apple Artists verification", "C and P copyright line ownership"]'::jsonb, 'Apply for Distribution', 'border-purple-500/40 hover:border-purple-500/60 bg-purple-950/20', false, 2),
('elite', 'Elite Label Plan', 2499.00, 1999.00, 'Best Value', 'year', 'annual', 'The ultimate toolkit for serious professional artists and indie labels.', false, true, '["Distribute to 150+ digital streaming platforms", "95% royalty split to absolute artist", "2-3 days fastest express release", "Dedicated WhatsApp, call & email support", "Get showcased directly at Wavora events", "Spotify and Apple Artists verification", "Official Artist Channel (OAC) setup", "Next-gen AI music distribution", "Custom record label name branding", "C and P copyright line ownership"]'::jsonb, 'Apply for Distribution', 'border-cyan-500/30 hover:border-cyan-500/50 bg-cyan-950/15', false, 3),
('single-basic', 'Basic Single', 49.00, 19.00, 'Early Bird', 'one-time release', 'single', 'Launch a single track directly to top platforms. Standard validation & 80% split.', false, true, '["Distribute to 150+ digital streaming platforms", "80% royalty split to absolute artist", "7 days standard turnaround time", "Standard support via WhatsApp, call & email", "Free ISRC and UPC barcode generation"]'::jsonb, 'Launch Single Track', 'border-white/10 hover:border-white/20 bg-neutral-900/40', false, 4),
('single-pro', 'Pro Single', 99.00, 39.00, 'Most Popular', 'one-time release', 'single', 'Expedited single track launch with synced lyrics metadata and 90% artist split.', true, true, '["Distribute to 150+ digital streaming platforms", "90% royalty split to absolute artist", "3-5 days expedited release", "Priority WhatsApp, email & call support", "Synchronized lyrics text syncing support", "Free ISRC and UPC barcode generation", "C and P copyright line ownership"]'::jsonb, 'Launch Single Track', 'border-purple-500/40 hover:border-purple-500/60 bg-purple-950/20', false, 5),
('single-elite', 'Elite Single (Dolby Atmos & Pro)', 199.00, 79.00, 'All-Inclusive', 'one-time release', 'single', 'All-inclusive single track distribution with Spatial Audio/Dolby Atmos delivery & 95% split.', false, true, '["Distribute to 150+ digital streaming platforms", "95% royalty split to absolute artist", "2-3 days fastest express release", "Dedicated WhatsApp, call & email support", "Professional Dolby Atmos / Spatial Audio checks", "YouTube Content ID audio fingerprinting", "Synchronized lyrics text syncing support", "Free ISRC and UPC barcode generation", "C and P copyright line ownership", "Custom record label name branding"]'::jsonb, 'Launch Single Track', 'border-cyan-500/30 hover:border-cyan-500/50 bg-cyan-950/15', false, 6)
ON CONFLICT (id) DO NOTHING;

-- 2. PROMOTIONAL OFFERS TABLE (PROMO PRICING OVERRIDES)
CREATE TABLE IF NOT EXISTS public.plan_offers (
    plan_id TEXT PRIMARY KEY,
    annual_offer_price DECIMAL(10, 2),
    monthly_offer_price DECIMAL(10, 2),
    one_time_offer_price DECIMAL(10, 2),
    offer_label TEXT,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.plan_offers ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS wavora_policy_select_plan_offers ON public.plan_offers;
DROP POLICY IF EXISTS wavora_policy_insert_plan_offers ON public.plan_offers;
DROP POLICY IF EXISTS wavora_policy_update_plan_offers ON public.plan_offers;
DROP POLICY IF EXISTS wavora_policy_delete_plan_offers ON public.plan_offers;

CREATE POLICY wavora_policy_select_plan_offers ON public.plan_offers FOR SELECT USING (true);
CREATE POLICY wavora_policy_insert_plan_offers ON public.plan_offers FOR INSERT WITH CHECK (true);
CREATE POLICY wavora_policy_update_plan_offers ON public.plan_offers FOR UPDATE USING (true);
CREATE POLICY wavora_policy_delete_plan_offers ON public.plan_offers FOR DELETE USING (true);

-- Ensure columns exist on existing table setups as well
ALTER TABLE public.plan_offers ADD COLUMN IF NOT EXISTS annual_offer_price DECIMAL(10, 2);
ALTER TABLE public.plan_offers ADD COLUMN IF NOT EXISTS monthly_offer_price DECIMAL(10, 2);
ALTER TABLE public.plan_offers ADD COLUMN IF NOT EXISTS one_time_offer_price DECIMAL(10, 2);
ALTER TABLE public.plan_offers ADD COLUMN IF NOT EXISTS offer_label TEXT;

-- 3. SUBSCRIPTION & ANNUAL APPLICATIONS TABLE
CREATE TABLE IF NOT EXISTS public.applications (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID,
    plan TEXT NOT NULL,
    is_annual BOOLEAN DEFAULT false,
    email TEXT NOT NULL,
    full_name TEXT NOT NULL,
    stage_name TEXT,
    contact_number TEXT,
    referral TEXT,
    receipt TEXT,
    status TEXT DEFAULT 'pending',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.applications ADD COLUMN IF NOT EXISTS user_id UUID;
ALTER TABLE public.applications ADD COLUMN IF NOT EXISTS plan TEXT;
ALTER TABLE public.applications ADD COLUMN IF NOT EXISTS is_annual BOOLEAN DEFAULT false;
ALTER TABLE public.applications ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE public.applications ADD COLUMN IF NOT EXISTS full_name TEXT;
ALTER TABLE public.applications ADD COLUMN IF NOT EXISTS stage_name TEXT;
ALTER TABLE public.applications ADD COLUMN IF NOT EXISTS contact_number TEXT;
ALTER TABLE public.applications ADD COLUMN IF NOT EXISTS referral TEXT;
ALTER TABLE public.applications ADD COLUMN IF NOT EXISTS receipt TEXT;
ALTER TABLE public.applications ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'pending';

ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS wavora_policy_select_applications ON public.applications;
DROP POLICY IF EXISTS wavora_policy_insert_applications ON public.applications;
DROP POLICY IF EXISTS wavora_policy_update_applications ON public.applications;
DROP POLICY IF EXISTS wavora_policy_delete_applications ON public.applications;

CREATE POLICY wavora_policy_select_applications ON public.applications FOR SELECT USING (true);
CREATE POLICY wavora_policy_insert_applications ON public.applications FOR INSERT WITH CHECK (true);
CREATE POLICY wavora_policy_update_applications ON public.applications FOR UPDATE USING (true);
CREATE POLICY wavora_policy_delete_applications ON public.applications FOR DELETE USING (true);

-- 4. FREE DISTRIBUTION APPLICATIONS TABLE
CREATE TABLE IF NOT EXISTS public.free_applications (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL,
    instagram_handle TEXT NOT NULL,
    stage_name TEXT,
    primary_genre TEXT NOT NULL,
    spotify_profile TEXT,
    why_wavora TEXT,
    status TEXT DEFAULT 'pending',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.free_applications ADD COLUMN IF NOT EXISTS user_id UUID;
ALTER TABLE public.free_applications ADD COLUMN IF NOT EXISTS full_name TEXT;
ALTER TABLE public.free_applications ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE public.free_applications ADD COLUMN IF NOT EXISTS instagram_handle TEXT;
ALTER TABLE public.free_applications ADD COLUMN IF NOT EXISTS stage_name TEXT;
ALTER TABLE public.free_applications ADD COLUMN IF NOT EXISTS primary_genre TEXT;
ALTER TABLE public.free_applications ADD COLUMN IF NOT EXISTS spotify_profile TEXT;
ALTER TABLE public.free_applications ADD COLUMN IF NOT EXISTS why_wavora TEXT;
ALTER TABLE public.free_applications ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'pending';

ALTER TABLE public.free_applications ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS wavora_policy_select_free_apps ON public.free_applications;
DROP POLICY IF EXISTS wavora_policy_insert_free_apps ON public.free_applications;
DROP POLICY IF EXISTS wavora_policy_update_free_apps ON public.free_applications;
DROP POLICY IF EXISTS wavora_policy_delete_free_apps ON public.free_applications;

CREATE POLICY wavora_policy_select_free_apps ON public.free_applications FOR SELECT USING (true);
CREATE POLICY wavora_policy_insert_free_apps ON public.free_applications FOR INSERT WITH CHECK (true);
CREATE POLICY wavora_policy_update_free_apps ON public.free_applications FOR UPDATE USING (true);
CREATE POLICY wavora_policy_delete_free_apps ON public.free_applications FOR DELETE USING (true);

-- 5. SINGLE TRACK RELEASES TABLE
CREATE TABLE IF NOT EXISTS public.single_track_releases (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID,
    title TEXT NOT NULL,
    artist TEXT NOT NULL,
    featured_artists TEXT,
    genre TEXT NOT NULL,
    sub_genre TEXT,
    composer TEXT,
    lyricist TEXT,
    producer TEXT,
    license_type TEXT DEFAULT 'Original',
    release_date TEXT,
    label_name TEXT,
    is_dolby_atmos BOOLEAN DEFAULT false,
    has_content_id BOOLEAN DEFAULT false,
    is_explicit BOOLEAN DEFAULT false,
    spotify_profile TEXT,
    apple_music_profile TEXT,
    instagram_profile TEXT,
    lyrics TEXT,
    plan TEXT NOT NULL,
    price DECIMAL(10, 2) DEFAULT 0.00,
    status TEXT DEFAULT 'pending',
    audio_url TEXT,
    artwork_url TEXT,
    email TEXT,
    contact_number TEXT,
    language TEXT,
    clip_start_time TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.single_track_releases ADD COLUMN IF NOT EXISTS title TEXT;
ALTER TABLE public.single_track_releases ADD COLUMN IF NOT EXISTS artist TEXT;
ALTER TABLE public.single_track_releases ADD COLUMN IF NOT EXISTS featured_artists TEXT;
ALTER TABLE public.single_track_releases ADD COLUMN IF NOT EXISTS genre TEXT;
ALTER TABLE public.single_track_releases ADD COLUMN IF NOT EXISTS sub_genre TEXT;
ALTER TABLE public.single_track_releases ADD COLUMN IF NOT EXISTS composer TEXT;
ALTER TABLE public.single_track_releases ADD COLUMN IF NOT EXISTS lyricist TEXT;
ALTER TABLE public.single_track_releases ADD COLUMN IF NOT EXISTS producer TEXT;
ALTER TABLE public.single_track_releases ADD COLUMN IF NOT EXISTS license_type TEXT DEFAULT 'Original';
ALTER TABLE public.single_track_releases ADD COLUMN IF NOT EXISTS release_date TEXT;
ALTER TABLE public.single_track_releases ADD COLUMN IF NOT EXISTS label_name TEXT;
ALTER TABLE public.single_track_releases ADD COLUMN IF NOT EXISTS is_dolby_atmos BOOLEAN DEFAULT false;
ALTER TABLE public.single_track_releases ADD COLUMN IF NOT EXISTS has_content_id BOOLEAN DEFAULT false;
ALTER TABLE public.single_track_releases ADD COLUMN IF NOT EXISTS is_explicit BOOLEAN DEFAULT false;
ALTER TABLE public.single_track_releases ADD COLUMN IF NOT EXISTS spotify_profile TEXT;
ALTER TABLE public.single_track_releases ADD COLUMN IF NOT EXISTS apple_music_profile TEXT;
ALTER TABLE public.single_track_releases ADD COLUMN IF NOT EXISTS instagram_profile TEXT;
ALTER TABLE public.single_track_releases ADD COLUMN IF NOT EXISTS lyrics TEXT;
ALTER TABLE public.single_track_releases ADD COLUMN IF NOT EXISTS plan TEXT;
ALTER TABLE public.single_track_releases ADD COLUMN IF NOT EXISTS price DECIMAL(10, 2) DEFAULT 0.00;
ALTER TABLE public.single_track_releases ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'pending';
ALTER TABLE public.single_track_releases ADD COLUMN IF NOT EXISTS audio_url TEXT;
ALTER TABLE public.single_track_releases ADD COLUMN IF NOT EXISTS artwork_url TEXT;
ALTER TABLE public.single_track_releases ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE public.single_track_releases ADD COLUMN IF NOT EXISTS contact_number TEXT;
ALTER TABLE public.single_track_releases ADD COLUMN IF NOT EXISTS language TEXT;
ALTER TABLE public.single_track_releases ADD COLUMN IF NOT EXISTS clip_start_time TEXT;

ALTER TABLE public.single_track_releases ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS wavora_policy_select_single_releases ON public.single_track_releases;
DROP POLICY IF EXISTS wavora_policy_insert_single_releases ON public.single_track_releases;
DROP POLICY IF EXISTS wavora_policy_update_single_releases ON public.single_track_releases;
DROP POLICY IF EXISTS wavora_policy_delete_single_releases ON public.single_track_releases;

CREATE POLICY wavora_policy_select_single_releases ON public.single_track_releases FOR SELECT USING (true);
CREATE POLICY wavora_policy_insert_single_releases ON public.single_track_releases FOR INSERT WITH CHECK (true);
CREATE POLICY wavora_policy_update_single_releases ON public.single_track_releases FOR UPDATE USING (true);
CREATE POLICY wavora_policy_delete_single_releases ON public.single_track_releases FOR DELETE USING (true);

-- 6. STORAGE BUCKETS CONFIGURATION
INSERT INTO storage.buckets (id, name, public)
VALUES ('single-releases', 'single-releases', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public)
VALUES ('receipts', 'receipts', true)
ON CONFLICT (id) DO NOTHING;

-- Storage Policies for 'single-releases'
DROP POLICY IF EXISTS wavora_storage_singles ON storage.objects;
DROP POLICY IF EXISTS wavora_storage_select_single_releases ON storage.objects;
DROP POLICY IF EXISTS wavora_storage_insert_single_releases ON storage.objects;
DROP POLICY IF EXISTS wavora_storage_update_single_releases ON storage.objects;
DROP POLICY IF EXISTS wavora_storage_delete_single_releases ON storage.objects;

CREATE POLICY wavora_storage_select_single_releases ON storage.objects FOR SELECT USING (bucket_id = 'single-releases');
CREATE POLICY wavora_storage_insert_single_releases ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'single-releases');
CREATE POLICY wavora_storage_update_single_releases ON storage.objects FOR UPDATE USING (bucket_id = 'single-releases');
CREATE POLICY wavora_storage_delete_single_releases ON storage.objects FOR DELETE USING (bucket_id = 'single-releases');

-- Storage Policies for 'receipts'
DROP POLICY IF EXISTS wavora_storage_receipts ON storage.objects;
DROP POLICY IF EXISTS wavora_storage_select_receipts ON storage.objects;
DROP POLICY IF EXISTS wavora_storage_insert_receipts ON storage.objects;
DROP POLICY IF EXISTS wavora_storage_update_receipts ON storage.objects;
DROP POLICY IF EXISTS wavora_storage_delete_receipts ON storage.objects;

CREATE POLICY wavora_storage_select_receipts ON storage.objects FOR SELECT USING (bucket_id = 'receipts');
CREATE POLICY wavora_storage_insert_receipts ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'receipts');
CREATE POLICY wavora_storage_update_receipts ON storage.objects FOR UPDATE USING (bucket_id = 'receipts');
CREATE POLICY wavora_storage_delete_receipts ON storage.objects FOR DELETE USING (bucket_id = 'receipts');
`;

// Pre-seeded applications if none exist in localStorage
const MOCK_SEED_APPLICATIONS = [
  {
    id: "app-101",
    plan: "elite",
    isAnnual: true,
    email: "ritvik.sharma@wavestudio.in",
    fullName: "Ritvik Sharma",
    stageName: "RITVIK LIVE",
    contactNumber: "+91 94522 88102",
    referral: "Instagram",
    status: "pending",
    date: new Date(Date.now() - 3 * 3600 * 1000).toISOString(), // 3 hours ago
    receipt: "" // Will trigger generated mockup
  },
  {
    id: "app-102",
    plan: "pro",
    isAnnual: false,
    email: "ananya.pillai@vibebeats.com",
    fullName: "Ananya Pillai",
    stageName: "Ananya Cosmic",
    contactNumber: "+91 91223 44556",
    referral: "YouTube Showcase",
    status: "approved",
    date: new Date(Date.now() - 17 * 3600 * 1000).toISOString(), // 17 hours ago
    receipt: ""
  },
  {
    id: "app-103",
    plan: "basic",
    isAnnual: true,
    email: "kabir.verma@beats.in",
    fullName: "Kabir Verma",
    stageName: "DJ Hypebeast",
    contactNumber: "+91 98877 66554",
    referral: "Friend Recommendation",
    status: "approved",
    date: new Date(Date.now() - 40 * 3600 * 1000).toISOString(), // 1.5 days ago
    receipt: ""
  },
  {
    id: "app-104",
    plan: "pro",
    isAnnual: true,
    email: "samarth.jain@neonlabel.com",
    fullName: "Samarth Jain",
    stageName: "System Outage",
    contactNumber: "+91 95421 00223",
    referral: "Instagram",
    status: "rejected",
    date: new Date(Date.now() - 72 * 3600 * 1000).toISOString(), // 3 days ago
    receipt: ""
  }
];

// Pre-seeded free applications if none exist in localStorage
const MOCK_SEED_FREE_APPLICATIONS = [
  {
    id: "free-101",
    artistName: "MC Spitfire",
    realName: "Rohan Deshmukh",
    email: "spitfirerap@gmail.com",
    contactNumber: "+91 98334 22109",
    youtubeChannel: "youtube.com/@mc_spitfire",
    instagramId: "@spitfire_rap",
    spotifyId: "https://open.spotify.com/artist/dummy1",
    whyFree: "I am an upcoming underground rapper from Mumbai. I want to release my first mixtape without upfront investment.",
    status: "pending",
    created_at: new Date(Date.now() - 5 * 3600 * 1000).toISOString()
  },
  {
    id: "free-102",
    artistName: "Choreograph",
    realName: "Sarah Thomas",
    email: "sarahsongs@vibe.in",
    contactNumber: "+91 88772 11002",
    youtubeChannel: "youtube.com/@sarah_thomas",
    instagramId: "@sarah.thomas.music",
    spotifyId: "",
    whyFree: "Looking for premium release workflow with zero upfront costs. Ready to distribute globally.",
    status: "approved",
    created_at: new Date(Date.now() - 25 * 3600 * 1000).toISOString()
  }
];

const mapDbApplicationToClient = (row: any) => ({
  id: row.id,
  plan: row.plan,
  isAnnual: row.is_annual !== undefined ? row.is_annual : (row.isAnnual !== undefined ? row.isAnnual : true),
  email: row.email,
  fullName: row.full_name || row.fullName || "",
  stageName: row.stage_name || row.stageName || "",
  contactNumber: row.contact_number || row.contactNumber || "",
  referral: row.referral || "",
  receipt: row.receipt || "",
  status: row.status || "pending",
  userId: row.user_id || row.userId,
  date: row.created_at || row.date || new Date().toISOString()
});

interface AdminPanelProps {
  onBackToMain: () => void;
}

export default function AdminPanel({ onBackToMain }: AdminPanelProps) {
  // Auth state
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return localStorage.getItem("wavora_admin_auth") === "true";
  });
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Core Data State
  const [applications, setApplications] = useState<any[]>([]);
  const [selectedApp, setSelectedApp] = useState<any | null>(null);
  const [isFullScreenDetails, setIsFullScreenDetails] = useState(false);
  const [activeTab, setActiveTab] = useState<"submissions" | "free-submissions" | "single-releases" | "plans" | "smart-links">("submissions");
  const [offers, setOffers] = useState(() => getStoredOffers());
  const [smartLinks, setSmartLinks] = useState<SmartLink[]>([]);
  const [smartLinkSearch, setSmartLinkSearch] = useState("");
  const [smartLinkCopiedId, setSmartLinkCopiedId] = useState<string | null>(null);
  const [smartLinkConfirmDeleteId, setSmartLinkConfirmDeleteId] = useState<string | null>(null);
  const [isLoadingSmartLinks, setIsLoadingSmartLinks] = useState(false);

  // Plan Management State
  const [plansList, setPlansList] = useState<PricingPlan[]>(() => getStoredPlans());
  const [planFilter, setPlanFilter] = useState<"all" | "annual" | "single" | "free" | "active" | "inactive">("all");
  const [editingPlan, setEditingPlan] = useState<PricingPlan | null>(null);
  const [isCreatingPlan, setIsCreatingPlan] = useState(false);
  const [planModalOpen, setPlanModalOpen] = useState(false);
  const [availableFeatures, setAvailableFeatures] = useState<string[]>(() => getStoredFeatures());
  const [planForm, setPlanForm] = useState<Partial<PricingPlan>>({
    id: "",
    name: "",
    basePrice: 999,
    offerPrice: null,
    offerLabel: "",
    period: "year",
    planType: "annual",
    description: "",
    popular: false,
    isActive: true,
    features: [AVAILABLE_PLAN_FEATURES[0], AVAILABLE_PLAN_FEATURES[1], AVAILABLE_PLAN_FEATURES[5]],
    ctaText: "Apply for Distribution"
  });
  const [customFeatureText, setCustomFeatureText] = useState("");
  const [planSearchFeature, setPlanSearchFeature] = useState("");
  const [planActionMessage, setPlanActionMessage] = useState<string | null>(null);

  // Free Tier Applications State
  const [freeApplications, setFreeApplications] = useState<any[]>([]);
  const [selectedFreeApp, setSelectedFreeApp] = useState<any | null>(null);
  const [searchFreeQuery, setSearchFreeQuery] = useState("");
  const [selectedFreeStatus, setSelectedFreeStatus] = useState("all");

  // Single Track Releases State
  const [singleReleases, setSingleReleases] = useState<any[]>([]);
  const [selectedSingleRelease, setSelectedSingleRelease] = useState<any | null>(null);
  const [searchSingleQuery, setSearchSingleQuery] = useState("");
  const [selectedSingleStatus, setSelectedSingleStatus] = useState("all");
  const [showSqlSetup, setShowSqlSetup] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);
  const [copiedReleaseText, setCopiedReleaseText] = useState(false);

  const copySqlToClipboard = () => {
    navigator.clipboard.writeText(SUPABASE_SQL_CODE);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 2000);
  };

  const copyReleaseDetailsToClipboard = (single: any) => {
    if (!single) return;
    const genreParts = (single.genre || "").split(" - ");
    const primaryGenre = genreParts[0] || "Not specified";
    const subGenre = genreParts[1] || "None specified";
    
    const text = `
===== WAVORA MUSIC RELEASE METADATA =====
ID: ${single.id}
Title/Track: ${single.title}
Primary Artist(s): ${single.artist}
Featured Artist(s): ${single.featured_artists || 'None'}
Primary Genre: ${primaryGenre}
Sub Genre: ${subGenre}
Track Language: ${single.language || 'Not specified'}
Clip Start Time: ${single.clip_start_time || 'Not specified'}
Composer: ${single.composer || 'N/A'}
Lyricist: ${single.lyricist || 'N/A'}
Producer: ${single.producer || 'N/A'}
License Type: ${single.license_type || 'Original'}
Target Release Date: ${single.release_date || 'Not specified'}
Publisher / Record Label: ${single.label_name || 'Independent (Wavora Records)'}
Dolby Atmos spatial format: ${single.is_dolby_atmos ? 'Yes' : 'No'}
YouTube Content ID Protection: ${single.has_content_id ? 'Yes' : 'No'}
Explicit Lyrics Flag: ${single.is_explicit ? 'Yes' : 'No'}

----- CONTACT INFORMATION -----
Artist Email: ${single.email || 'N/A'}
Artist WhatsApp / Contact: ${single.contact_number || 'N/A'}

----- STREAM MUSIC LINKS -----
Spotify Profiles mapping: ${single.spotify_profile || 'Not provided'}
Apple Music Profiles mapping: ${single.apple_music_profile || 'Not provided'}
Instagram Profiles mapping: ${single.instagram_profile || 'Not provided'}

----- DISTRIBUTION DIGITAL ASSETS -----
Artwork image JPG File: ${single.artwork_url || 'Missing Link'}
Master WAV sound File: ${single.audio_url || 'Missing Link'}

----- ASSOCIATED LYRICS -----
${single.lyrics || 'No associated lyrics provided.'}
==========================================
`;
    navigator.clipboard.writeText(text.trim());
    setCopiedReleaseText(true);
    setTimeout(() => setCopiedReleaseText(false), 2000);
  };

  const parseArtistProfiles = (release: any) => {
    if (!release) return [];
    
    const profilesMap: Record<string, { type: 'Primary' | 'Featured', name: string, instagram: string, spotify: string, apple: string }> = {};

    const parseNameAndHandle = (str: string) => {
      const match = str.match(/(.*?)\s*\((.*?)\)/);
      if (match) {
        return { name: match[1].trim(), handle: match[2].trim() };
      }
      return { name: str.trim(), handle: "" };
    };

    // 1. Process Primaries
    if (release.artist) {
      const parts = release.artist.split(",");
      parts.forEach((p: string) => {
        const { name, handle } = parseNameAndHandle(p);
        if (name) {
          profilesMap[name.toLowerCase()] = {
            type: 'Primary',
            name,
            instagram: handle,
            spotify: "",
            apple: ""
          };
        }
      });
    }

    // 2. Process Featureds
    if (release.featured_artists) {
      const parts = release.featured_artists.split(",");
      parts.forEach((p: string) => {
        const { name, handle } = parseNameAndHandle(p);
        if (name) {
          profilesMap[name.toLowerCase()] = {
            type: 'Featured',
            name,
            instagram: handle,
            spotify: "",
            apple: ""
          };
        }
      });
    }

    // Process profiles columns
    const parseProfilesColumn = (colVal: string, key: 'spotify' | 'apple') => {
      if (!colVal) return;
      const items = colVal.split("|");
      items.forEach((item: string) => {
        const trimItem = item.trim();
        if (!trimItem) return;

        let isFeatured = false;
        let workStr = trimItem;
        if (trimItem.startsWith("Featured:")) {
          isFeatured = true;
          workStr = trimItem.replace(/^Featured:\s*/, "");
        }

        const colonIndex = workStr.indexOf(":");
        if (colonIndex !== -1) {
          const artistName = workStr.substring(0, colonIndex).trim();
          const link = workStr.substring(colonIndex + 1).trim();
          const mapKey = artistName.toLowerCase();

          if (profilesMap[mapKey]) {
            profilesMap[mapKey][key] = link;
          } else {
            profilesMap[mapKey] = {
              type: isFeatured ? 'Featured' : 'Primary',
              name: artistName,
              instagram: "",
              spotify: key === 'spotify' ? link : "",
              apple: key === 'apple' ? link : ""
            };
          }
        }
      });
    };

    parseProfilesColumn(release.spotify_profile, 'spotify');
    parseProfilesColumn(release.apple_music_profile, 'apple');

    if (release.instagram_profile) {
      const items = release.instagram_profile.split("|");
      items.forEach((item: string) => {
        const trimItem = item.trim();
        if (!trimItem) return;

        let isFeatured = false;
        let workStr = trimItem;
        if (trimItem.startsWith("Featured:")) {
          isFeatured = true;
          workStr = trimItem.replace(/^Featured:\s*/, "");
        }

        const colonIndex = workStr.indexOf(":");
        if (colonIndex !== -1) {
          const artistName = workStr.substring(0, colonIndex).trim();
          const handle = workStr.substring(colonIndex + 1).trim();
          const mapKey = artistName.toLowerCase();

          if (profilesMap[mapKey]) {
            if (handle && handle !== "Not Available") {
              profilesMap[mapKey].instagram = handle;
            }
          } else {
            profilesMap[mapKey] = {
              type: isFeatured ? 'Featured' : 'Primary',
              name: artistName,
              instagram: handle === "Not Available" ? "" : handle,
              spotify: "",
              apple: ""
            };
          }
        }
      });
    }

    return Object.values(profilesMap);
  };

  // Filter and Search States
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTier, setSelectedTier] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [selectedPeriod, setSelectedPeriod] = useState("all");
  const [sortBy, setSortBy] = useState("date"); // or "name"
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

  // Load and refresh entries from Supabase + fallback localStorage
  const loadApplications = async () => {
    try {
      const { data, error } = await supabase
        .from("applications")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        throw error;
      }

      if (data && data.length > 0) {
        const mapped = data.map(mapDbApplicationToClient);
        setApplications(mapped);
        localStorage.setItem("wavora_applications", JSON.stringify(mapped));
        return;
      }
    } catch (err) {
      console.warn("Could not load from Supabase applications, falling back to local storage:", err);
    }

    let stored = localStorage.getItem("wavora_applications");
    if (!stored) {
      // Seed initial mock data
      localStorage.setItem("wavora_applications", JSON.stringify(MOCK_SEED_APPLICATIONS));
      setApplications(MOCK_SEED_APPLICATIONS);
    } else {
      try {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          setApplications(parsed.map(mapDbApplicationToClient));
        } else {
          setApplications([]);
        }
      } catch (err) {
        setApplications([]);
      }
    }
  };

  const loadFreeApplications = async () => {
    try {
      const { data, error } = await supabase
        .from("free_applications")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        throw error;
      }

      if (data) {
        const mapped = data.map((row: any) => ({
          id: row.id,
          artistName: row.artist_name || row.artistName || "",
          realName: row.real_name || row.realName || "",
          email: row.email,
          contactNumber: row.contact_number || row.contactNumber || "",
          youtubeChannel: row.youtube_channel || row.youtubeChannel || "",
          instagramId: row.instagram_id || row.instagramId || "",
          spotifyId: row.spotify_id || row.spotifyId || "",
          whyFree: row.why_free || row.whyFree || "",
          status: row.status || "pending",
          date: row.created_at || row.date || new Date().toISOString()
        }));

        // Merge with local-only items that failed Supabase insertion (missing columns etc)
        let localOnlyApps: any[] = [];
        try {
          const stored = localStorage.getItem("wavora_free_applications");
          if (stored) {
            const parsed = JSON.parse(stored);
            if (Array.isArray(parsed)) {
              localOnlyApps = parsed.filter(item => typeof item.id === "string" && item.id.startsWith("free-"));
            }
          }
        } catch(e) {}
        
        // Ensure to remove duplicates if somehow local item got same ID
        const finalMerged = [...localOnlyApps, ...mapped];

        setFreeApplications(finalMerged);
        localStorage.setItem("wavora_free_applications", JSON.stringify(finalMerged));
        return;
      }
    } catch (err) {
      console.warn("Could not load from Supabase free_applications, falling back to local storage:", err);
    }

    let stored = localStorage.getItem("wavora_free_applications");
    if (!stored) {
      // Seed initial mock free data
      localStorage.setItem("wavora_free_applications", JSON.stringify(MOCK_SEED_FREE_APPLICATIONS));
      setFreeApplications(MOCK_SEED_FREE_APPLICATIONS);
    } else {
      try {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          setFreeApplications(parsed);
        } else {
          setFreeApplications([]);
        }
      } catch (err) {
        setFreeApplications([]);
      }
    }
  };

  const loadSingleReleases = async () => {
    try {
      const { data, error } = await supabase
        .from("single_track_releases")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        throw error;
      }

      if (data) {
        setSingleReleases(data);
        localStorage.setItem("wavora_single_track_releases", JSON.stringify(data));
        return;
      }
    } catch (err) {
      console.warn("Could not load from Supabase single_track_releases, falling back to local storage:", err);
    }

    let stored = localStorage.getItem("wavora_single_track_releases");
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          setSingleReleases(parsed);
        } else {
          setSingleReleases([]);
        }
      } catch (err) {
        setSingleReleases([]);
      }
    } else {
      setSingleReleases([]);
    }
  };

  const loadSmartLinks = async () => {
    setIsLoadingSmartLinks(true);
    try {
      setSmartLinks(getSmartLinks());
      const latest = await getSmartLinksFromSupabase();
      setSmartLinks(latest);
    } finally {
      setIsLoadingSmartLinks(false);
    }
  };

  useEffect(() => {
    loadApplications();
    loadFreeApplications();
    loadSingleReleases();
    setPlansList(getStoredPlans());
    if (isAuthenticated) {
      loadSmartLinks();
    }
    const handleStorageChange = () => {
      loadApplications();
      loadFreeApplications();
      loadSingleReleases();
      setPlansList(getStoredPlans());
      if (isAuthenticated) {
        loadSmartLinks();
      }
    };
    const handleFreeChange = () => {
      loadFreeApplications();
    };
    const handleSingleChange = () => {
      loadSingleReleases();
    };
    const handlePlansChange = () => {
      setPlansList(getStoredPlans());
    };
    const handleSmartLinksChange = () => {
      if (isAuthenticated) {
        setSmartLinks(getSmartLinks());
      }
    };
    window.addEventListener("wavora_smart_links_updated", handleSmartLinksChange);
    window.addEventListener("storage", handleStorageChange);
    window.addEventListener("wavora_free_applications_updated", handleFreeChange);
    window.addEventListener("wavora_single_track_releases_updated", handleSingleChange);
    window.addEventListener("wavora_plans_updated", handlePlansChange);
    return () => {
      window.removeEventListener("wavora_smart_links_updated", handleSmartLinksChange);
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener("wavora_free_applications_updated", handleFreeChange);
      window.removeEventListener("wavora_single_track_releases_updated", handleSingleChange);
      window.removeEventListener("wavora_plans_updated", handlePlansChange);
    };
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) {
      setSmartLinks([]);
    }
  }, [isAuthenticated]);

  // Set selected application to the first pending one if nothing is selected yet
  useEffect(() => {
    if (applications.length > 0 && !selectedApp) {
      const pending = applications.find(a => a.status === "pending");
      setSelectedApp(pending || applications[0]);
    } else if (selectedApp) {
      // Keep selected app in sync if the list updates
      const updated = applications.find(a => a.id === selectedApp.id);
      if (updated) setSelectedApp(updated);
    }
  }, [applications]);

  // Set selected free application to the first pending one if nothing is selected yet
  useEffect(() => {
    if (freeApplications.length > 0 && !selectedFreeApp) {
      const pending = freeApplications.find(f => f.status === "pending");
      setSelectedFreeApp(pending || freeApplications[0]);
    } else if (selectedFreeApp) {
      const updated = freeApplications.find(f => f.id === selectedFreeApp.id);
      if (updated) setSelectedFreeApp(updated);
    }
  }, [freeApplications]);

  // Set selected single release to the first one if nothing is selected yet
  useEffect(() => {
    if (singleReleases.length > 0 && !selectedSingleRelease) {
      setSelectedSingleRelease(singleReleases[0]);
    } else if (selectedSingleRelease) {
      const updated = singleReleases.find(r => r.id === selectedSingleRelease.id);
      if (updated) setSelectedSingleRelease(updated);
    }
  }, [singleReleases]);

  // Login handler
  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");

    if (!email || !password) {
      setLoginError("Please enter both email and password.");
      return;
    }

    if (email === "admin@g.g" && password === "232323") {
      setIsLoggingIn(true);
      setTimeout(() => {
        setIsAuthenticated(true);
        setIsLoggingIn(false);
        localStorage.setItem("wavora_admin_auth", "true");
      }, 1000);
    } else {
      setLoginError("Invalid email address or passcode.");
    }
  };

  // Logout handler
  const handleLogout = () => {
    setIsAuthenticated(false);
    localStorage.removeItem("wavora_admin_auth");
  };

  // Change Application status
  const updateStatus = async (appId: string, status: "pending" | "approved" | "rejected") => {
    const updated = applications.map(app => {
      if (app.id === appId) {
        return { ...app, status };
      }
      return app;
    });
    setApplications(updated);
    localStorage.setItem("wavora_applications", JSON.stringify(updated));

    const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(appId);
    if (!isUUID) return;

    try {
      const { error } = await supabase
        .from("applications")
        .update({ status })
        .eq("id", appId);
      if (error) {
        console.warn("Could not sync updated status with Supabase:", error);
      }
    } catch (err) {
      console.warn("Exception during remote status update:", err);
    }
  };

  // Delete Application
  const deleteApp = async (appId: string) => {
    const updated = applications.filter(app => app.id !== appId);
    setApplications(updated);
    localStorage.setItem("wavora_applications", JSON.stringify(updated));
    if (selectedApp && selectedApp.id === appId) {
      setSelectedApp(updated[0] || null);
    }

    const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(appId);
    if (!isUUID) return;

    try {
      const { error } = await supabase
        .from("applications")
        .delete()
        .eq("id", appId);
      if (error) {
        console.warn("Could not remove record from Supabase:", error);
      }
    } catch (err) {
      console.warn("Exception during remote deletion:", err);
    }
  };

  // Change Free Application status
  const updateFreeStatus = async (appId: string, status: "pending" | "approved" | "rejected") => {
    const updated = freeApplications.map(app => {
      if (app.id === appId) {
        return { ...app, status };
      }
      return app;
    });
    setFreeApplications(updated);
    localStorage.setItem("wavora_free_applications", JSON.stringify(updated));

    const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(appId);
    if (!isUUID) return;

    try {
      const { error } = await supabase
        .from("free_applications")
        .update({ status })
        .eq("id", appId);
      if (error) {
        console.warn("Could not sync updated status with Supabase:", error);
      }
    } catch (err) {
      console.warn("Exception during remote status update:", err);
    }
  };

  // Delete Free Application
  const deleteFreeApp = async (appId: string) => {
    const updated = freeApplications.filter(app => app.id !== appId);
    setFreeApplications(updated);
    localStorage.setItem("wavora_free_applications", JSON.stringify(updated));
    if (selectedFreeApp && selectedFreeApp.id === appId) {
      setSelectedFreeApp(updated[0] || null);
    }

    const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(appId);
    if (!isUUID) return;

    try {
      const { error } = await supabase
        .from("free_applications")
        .delete()
        .eq("id", appId);
      if (error) {
        console.warn("Could not remove record from Supabase:", error);
      }
    } catch (err) {
      console.warn("Exception during remote deletion:", err);
    }
  };

  // Change Single Track release status
  const updateSingleStatus = async (releaseId: string | number, status: string) => {
    const updated = singleReleases.map(rel => {
      if (rel.id === releaseId) {
        return { ...rel, status };
      }
      return rel;
    });
    setSingleReleases(updated);
    localStorage.setItem("wavora_single_track_releases", JSON.stringify(updated));

    const isStringId = typeof releaseId === "string";
    const isUUID = isStringId && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(releaseId);
    if (!isUUID) return;

    try {
      const { error } = await supabase
        .from("single_track_releases")
        .update({ status })
        .eq("id", releaseId);
      if (error) {
        console.warn("Could not sync updated single release status with Supabase:", error);
      }
    } catch (err) {
      console.warn("Exception during remote single release status update:", err);
    }
  };

  // Delete Single Release
  const deleteSingleRelease = async (releaseId: string | number) => {
    const updated = singleReleases.filter(rel => rel.id !== releaseId);
    setSingleReleases(updated);
    localStorage.setItem("wavora_single_track_releases", JSON.stringify(updated));
    if (selectedSingleRelease && selectedSingleRelease.id === releaseId) {
      setSelectedSingleRelease(updated[0] || null);
    }

    const isStringId = typeof releaseId === "string";
    const isUUID = isStringId && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(releaseId);
    if (!isUUID) return;

    try {
      const { error } = await supabase
        .from("single_track_releases")
        .delete()
        .eq("id", releaseId);
      if (error) {
        console.warn("Could not remove single release from Supabase:", error);
      }
    } catch (err) {
      console.warn("Exception during remote single release deletion:", err);
    }
  };

  // Plan Management Handlers
  const handleTogglePlanActive = (planId: string) => {
    const res = togglePlanActive(planId);
    setPlansList(getStoredPlans());
    setPlanActionMessage(res.message);
    setTimeout(() => setPlanActionMessage(null), 3500);
  };

  const handleOpenNewPlan = () => {
    setIsCreatingPlan(true);
    setEditingPlan(null);
    const freshFeatures = getStoredFeatures();
    setAvailableFeatures(freshFeatures);
    setPlanForm({
      id: `custom-plan-${Date.now()}`,
      name: "",
      basePrice: 999,
      offerPrice: null,
      offerLabel: "",
      period: "year",
      planType: "annual",
      description: "",
      popular: false,
      isActive: true,
      features: [
        freshFeatures[0] || "Distribute to 150+ digital streaming platforms",
        freshFeatures[1] || "80% royalty split to absolute artist",
        freshFeatures[3] || "Standard support via WhatsApp, call & email"
      ],
      ctaText: "Apply for Distribution",
      isCustom: true
    });
    setCustomFeatureText("");
    setPlanModalOpen(true);
  };

  const handleOpenEditPlan = (plan: PricingPlan) => {
    setIsCreatingPlan(false);
    setEditingPlan(plan);
    setAvailableFeatures(getStoredFeatures());
    setPlanForm({
      ...plan,
      features: [...plan.features]
    });
    setCustomFeatureText("");
    setPlanModalOpen(true);
  };

  const handleSavePlanForm = () => {
    if (!planForm.name || !planForm.name.trim()) {
      alert("Please provide a name for the plan.");
      return;
    }
    if (planForm.basePrice === undefined || planForm.basePrice === null || planForm.basePrice < 0) {
      alert("Please provide a valid base price.");
      return;
    }
    if (!planForm.features || planForm.features.length === 0) {
      alert("Please select at least 1 feature for this plan.");
      return;
    }

    let planId = planForm.id;
    if (!planId || planId.trim() === "") {
      const prefix = planForm.planType === "single" ? "single-" : planForm.planType === "free" ? "free-" : "";
      const slug = planForm.name.toLowerCase().replace(/[^a-z0-9]/g, "-").replace(/-+/g, "-");
      planId = `${prefix}${slug}-${Date.now().toString().slice(-4)}`;
    }

    const planToSave: PricingPlan = {
      id: planId,
      name: planForm.name.trim(),
      basePrice: Number(planForm.basePrice),
      offerPrice: planForm.offerPrice !== null && planForm.offerPrice !== undefined && planForm.offerPrice > 0 ? Number(planForm.offerPrice) : null,
      offerLabel: planForm.offerLabel?.trim() || "",
      period: planForm.period || (planForm.planType === "free" ? "forever" : planForm.planType === "single" ? "one-time release" : "year"),
      planType: planForm.planType || "annual",
      description: planForm.description?.trim() || "",
      popular: Boolean(planForm.popular),
      isActive: planForm.isActive !== false,
      features: planForm.features || [],
      ctaText: planForm.ctaText?.trim() || (planForm.planType === "free" ? "Apply for Free" : planForm.planType === "single" ? "Launch Single Track" : "Apply for Distribution"),
      isCustom: planForm.isCustom ?? true,
      accent: planForm.accent || (planForm.planType === "free" ? "border-emerald-500/40 hover:border-emerald-500/60 bg-emerald-950/20" : planForm.planType === "single" ? "border-cyan-500/30 hover:border-cyan-500/50 bg-cyan-950/15" : "border-purple-500/40 hover:border-purple-500/60 bg-purple-950/20")
    };

    saveOrUpdatePlan(planToSave);
    setPlansList(getStoredPlans());
    setPlanModalOpen(false);
    setPlanActionMessage(`Plan "${planToSave.name}" saved successfully and synced live.`);
    setTimeout(() => setPlanActionMessage(null), 3500);
  };

  const handleDeletePlan = (planId: string, planName: string) => {
    if (confirm(`Are you sure you want to permanently delete plan "${planName}"?`)) {
      deletePlan(planId);
      setPlansList(getStoredPlans());
      setPlanActionMessage(`Plan "${planName}" deleted.`);
      setTimeout(() => setPlanActionMessage(null), 3500);
    }
  };

  const handleResetPlans = () => {
    if (confirm("Reset all plans back to default Wavora catalog (including Free, Basic, Pro, Elite)?")) {
      resetPlansToDefault();
      setPlansList(getStoredPlans());
      setPlanActionMessage("All plans reset to platform defaults.");
      setTimeout(() => setPlanActionMessage(null), 3500);
    }
  };

  const handleMovePlanPosition = (planId: string, direction: "up" | "down") => {
    const reordered = movePlanOrder(planId, direction);
    setPlansList(reordered);
    setPlanActionMessage("Plan position order updated and synced live.");
    setTimeout(() => setPlanActionMessage(null), 2500);
  };

  const handleToggleFeatureInPlan = (feature: string) => {
    const current = planForm.features || [];
    if (current.includes(feature)) {
      setPlanForm(prev => ({
        ...prev,
        features: current.filter(f => f !== feature)
      }));
    } else {
      setPlanForm(prev => ({
        ...prev,
        features: [...current, feature]
      }));
    }
  };

  const handleMoveFeatureInSequence = (index: number, direction: "up" | "down", e: React.MouseEvent) => {
    e.stopPropagation();
    const currentFeatures = [...(planForm.features || [])];
    if (direction === "up" && index > 0) {
      const temp = currentFeatures[index];
      currentFeatures[index] = currentFeatures[index - 1];
      currentFeatures[index - 1] = temp;
    } else if (direction === "down" && index < currentFeatures.length - 1) {
      const temp = currentFeatures[index];
      currentFeatures[index] = currentFeatures[index + 1];
      currentFeatures[index + 1] = temp;
    }
    setPlanForm(prev => ({ ...prev, features: currentFeatures }));
  };

  const handleAddNewChecklistItem = () => {
    if (!customFeatureText.trim()) return;
    const trimmed = customFeatureText.trim();
    const updatedFeatures = addFeatureToChecklist(trimmed);
    setAvailableFeatures(updatedFeatures);

    const current = planForm.features || [];
    if (!current.includes(trimmed)) {
      setPlanForm(prev => ({
        ...prev,
        features: [...current, trimmed]
      }));
    }
    setCustomFeatureText("");
  };

  const handleRemoveChecklistItem = (featureToRemove: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm(`Delete "${featureToRemove}" from master feature checklist?`)) {
      const updated = removeFeatureFromChecklist(featureToRemove);
      setAvailableFeatures(updated);
      setPlanForm(prev => ({
        ...prev,
        features: (prev.features || []).filter(f => f !== featureToRemove)
      }));
    }
  };

  // Reset to default seed data of 4 mock items + clear localStorage overrides
  const handleResetData = () => {
    if (confirm("This will reset all application data back to the demo mock profiles. Proceed?")) {
      localStorage.setItem("wavora_applications", JSON.stringify(MOCK_SEED_APPLICATIONS));
      setApplications(MOCK_SEED_APPLICATIONS);
      setSelectedApp(MOCK_SEED_APPLICATIONS[0]);
    }
  };

  const handleSaveOffers = (updatedOffers: typeof offers) => {
    saveStoredOffers(updatedOffers);
    setOffers(updatedOffers);
  };

  const handleClearOffers = () => {
    if (confirm("Reset promotional offers back to normal? This will clear all active discount prices.")) {
      const resetOffers = {
        basic: { planId: "basic", annualOfferPrice: null, monthlyOfferPrice: null, oneTimeOfferPrice: null, offerLabel: "" },
        pro: { planId: "pro", annualOfferPrice: null, monthlyOfferPrice: null, oneTimeOfferPrice: null, offerLabel: "" },
        elite: { planId: "elite", annualOfferPrice: null, monthlyOfferPrice: null, oneTimeOfferPrice: null, offerLabel: "" }
      };
      saveStoredOffers(resetOffers);
      setOffers(resetOffers);
    }
  };

  // Add a quick random synthetic application to test inflow
  const handleAddDemoSubmission = async () => {
    const demoNames = [
      { full: "Rishabh Malhotra", stage: "RISH MIX", email: "rish@studio.in" },
      { full: "Kavya Iyer", stage: "Iyer Beats", email: "kavya.music@yahoo.com" },
      { full: "Devansh Mehta", stage: "Acoustic Dev", email: "devansh.mehta@gmail.com" },
      { full: "Siddharth Sen", stage: "Cosmo Synth", email: "sid.sen@outlook.com" }
    ];
    const item = demoNames[Math.floor(Math.random() * demoNames.length)];
    const plans = ["basic", "pro", "elite"];
    const plan = plans[Math.floor(Math.random() * plans.length)];
    const isAnnual = Math.random() > 0.4;
    const referrals = ["Instagram", "Google Search", "YouTube Showcase", "Word of Mouth"];
    const referral = referrals[Math.floor(Math.random() * referrals.length)];

    // Generate a valid UUID if possible, or fallback
    const newAppId = crypto.randomUUID ? crypto.randomUUID() : `app-${Date.now()}`;

    const newApp = {
      id: newAppId,
      plan,
      isAnnual,
      email: item.email,
      fullName: item.full,
      stageName: item.stage,
      contactNumber: `+91 900${Math.floor(1000000 + Math.random() * 9000000)}`,
      referral,
      status: "pending",
      date: new Date().toISOString(),
      receipt: ""
    };

    const updated = [newApp, ...applications];
    setApplications(updated);
    localStorage.setItem("wavora_applications", JSON.stringify(updated));
    setSelectedApp(newApp);

    try {
      const { error } = await supabase.from("applications").insert([{
        id: newAppId,
        plan: newApp.plan,
        is_annual: newApp.isAnnual,
        email: newApp.email,
        full_name: newApp.fullName,
        stage_name: newApp.stageName,
        contact_number: newApp.contactNumber,
        referral: newApp.referral,
        receipt: newApp.receipt,
        status: newApp.status,
        user_id: null
      }]);
      if (error) {
        console.warn("Could not insert demo submission into Supabase:", error);
      }
    } catch (err) {
      console.warn("Exception seeding demo application into Supabase:", err);
    }
  };

  // Calculate pricing values
  const getAppPrice = (app: any) => {
    if (!app) return 0;
    const planStr = app.plan || "";
    if (planStr.endsWith("_single") || planStr.includes("single")) {
      const cleanPlan = planStr.replace("_single", "");
      const prices: Record<string, number> = { basic: 19, pro: 39, elite: 79 };
      return prices[cleanPlan] || 39;
    }
    return getPlanPriceDetails(app.plan, app.isAnnual).finalPrice;
  };

  // Calculations for dashboard counters
  const totalCount = applications.length;
  const pendingCount = applications.filter(a => a.status === "pending").length;
  const approvedCount = applications.filter(a => a.status === "approved").length;
  const rejectedCount = applications.filter(a => a.status === "rejected").length;

  const totalProjectedVolume = applications
    .filter(a => a.status === "approved")
    .reduce((sum, app) => sum + getAppPrice(app), 0);

  const conversionPercentage = totalCount > 0 
    ? Math.round((approvedCount / totalCount) * 100) 
    : 0;

  // Filter and Search Free Applications
  const filteredFreeApps = freeApplications.filter(f => {
    const query = searchFreeQuery.toLowerCase().trim();
    const matchesSearch = !query || 
      (f.artistName || "").toLowerCase().includes(query) ||
      (f.realName || "").toLowerCase().includes(query) ||
      (f.email || "").toLowerCase().includes(query) ||
      (f.instagramId || "").toLowerCase().includes(query);

    const matchesStatus = selectedFreeStatus === "all" || f.status === selectedFreeStatus;

    return matchesSearch && matchesStatus;
  });

  // Filter and Search Single Track Releases
  const filteredSingleReleases = singleReleases.filter(r => {
    const query = searchSingleQuery.toLowerCase().trim();
    const matchesSearch = !query ||
      (r.title || "").toLowerCase().includes(query) ||
      (r.artist || "").toLowerCase().includes(query) ||
      (r.featured_artists || "").toLowerCase().includes(query) ||
      (r.genre || "").toLowerCase().includes(query) ||
      (r.license_type || "").toLowerCase().includes(query);

    const matchesStatus = selectedSingleStatus === "all" || r.status === selectedSingleStatus;

    return matchesSearch && matchesStatus;
  });

  // Sorting and Filtering logik
  const filteredApps = applications.filter(app => {
    // Search filter
    const searchLower = searchQuery.toLowerCase();
    const matchesSearch = 
      app.fullName?.toLowerCase().includes(searchLower) ||
      app.stageName?.toLowerCase().includes(searchLower) ||
      app.email?.toLowerCase().includes(searchLower) ||
      app.contactNumber?.includes(searchQuery);

    // Tier filter
    const matchesTier = selectedTier === "all" || app.plan === selectedTier;

    // Status filter
    const matchesStatus = selectedStatus === "all" || app.status === selectedStatus;

    // Period filter
    const matchesPeriod = 
      selectedPeriod === "all" || 
      (selectedPeriod === "annual" && app.isAnnual) || 
      (selectedPeriod === "monthly" && !app.isAnnual);

    return matchesSearch && matchesTier && matchesStatus && matchesPeriod;
  }).sort((a, b) => {
    let comparison = 0;
    if (sortBy === "date") {
      comparison = new Date(a.date).getTime() - new Date(b.date).getTime();
    } else if (sortBy === "name") {
      comparison = (a.stageName || "").localeCompare(b.stageName || "");
    } else if (sortBy === "plan") {
      comparison = (a.plan || "").localeCompare(b.plan || "");
    }
    return sortOrder === "desc" ? -comparison : comparison;
  });

  const toggleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder(prev => prev === "asc" ? "desc" : "asc");
    } else {
      setSortBy(field);
      setSortOrder("desc");
    }
  };

  // Helper date formatter
  const formatDate = (isoStr: string) => {
    try {
      const d = new Date(isoStr);
      return d.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      });
    } catch (e) {
      return isoStr;
    }
  };

  // CSS Class getters
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "approved":
        return "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20";
      case "rejected":
        return "bg-rose-500/10 text-rose-400 border border-rose-500/20";
      default:
        return "bg-amber-500/10 text-amber-400 border border-amber-500/20";
    }
  };

  const getPlanBadge = (plan: string) => {
    switch (plan) {
      case "elite":
        return "bg-cyan-500/10 text-cyan-400 border border-cyan-500/25";
      case "pro":
        return "bg-purple-500/10 text-purple-400 border border-purple-500/25";
      default:
        return "bg-gray-400/10 text-gray-300 border border-white/5";
    }
  };

  // Render Authentication Wall
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#060608] text-white flex flex-col justify-between font-sans relative" id="admin-login-screen">
        {/* Ambient grids/gradients */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_60%_at_50%_40%,rgba(139,92,246,0.06),transparent)] pointer-events-none" />
        <div className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-purple-500/20 to-transparent" />
        
        {/* Top Header Row of login */}
        <header className="p-6 flex items-center justify-between border-b border-white/5 backdrop-blur-sm z-15">
          <div className="flex items-center gap-1">
            <Logo hideTagline={true} width={130} height={38} className="h-9 w-auto" />
            <div className="h-5 w-[1.5px] bg-white/10 mx-2" />
            <span className="text-[10px] font-bold uppercase tracking-widest text-purple-400 font-mono">
              Admin Portal
            </span>
          </div>
          <button 
            type="button"
            onClick={onBackToMain}
            className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-white transition-colors cursor-pointer group"
          >
            <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-1" />
            Back to Wavora Live
          </button>
        </header>

        {/* Auth Body Centered */}
        <div className="flex-grow flex items-center justify-center p-4 z-10">
          <div className="w-full max-w-md bg-[#0B0B0F]/65 border border-white/10 rounded-2xl p-8 backdrop-blur-xl shadow-[0_20px_50px_rgba(0,0,0,0.8),inset_0_1px_1px_rgba(255,255,255,0.1)] relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/5 blur-[50px] rounded-full" />
            
            <div className="text-center space-y-2 mb-8">
              <div className="w-12 h-12 bg-purple-500/10 border border-purple-500/25 rounded-xl flex items-center justify-center mx-auto text-purple-400 shadow-[0_0_20px_rgba(139,92,246,0.15)]">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <h2 className="text-xl font-bold tracking-tight text-white uppercase mt-4">
                Access Gateway
              </h2>
              <p className="text-xs text-gray-400 max-w-[280px] mx-auto leading-relaxed">
                Provide authorized administrator credentials to review pending UPI payments and onboard artist plans.
              </p>
            </div>

            <form onSubmit={handleLogin} className="space-y-4">
              {loginError && (
                <div className="p-3.5 rounded-lg bg-rose-500/10 border border-rose-500/20 text-xs text-rose-400 flex items-center gap-2 font-medium">
                  <ShieldAlert className="h-4 w-4 shrink-0" />
                  <span>{loginError}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest font-mono">
                  Administrator Email
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@g.g"
                    className="w-full pl-10 pr-4 py-3 bg-[#050507] border border-white/10 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-purple-500 focus:border-purple-500 text-white placeholder-gray-600 transition-all font-mono"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest font-mono">
                  Security Passcode
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••"
                  className="w-full px-4 py-3 bg-[#050507] border border-white/10 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-purple-500 focus:border-purple-500 text-white placeholder-gray-600 transition-all font-mono tracking-widest"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={isLoggingIn}
                className="w-full py-3.5 mt-2 rounded-xl bg-white text-black font-extrabold text-xs uppercase tracking-widest hover:opacity-95 transition-opacity flex items-center justify-center gap-1.5 cursor-pointer shadow-[0_4px_20px_rgba(255,255,255,0.05)]"
              >
                {isLoggingIn ? "Authenticating Session..." : "Verify Identity"}
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-white/5 text-center">
              <span className="text-[9px] text-gray-500 block">
                Session security complies with WAVORA distribution guidelines.
              </span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <footer className="p-6 border-t border-white/5 text-center text-xs text-gray-500 backdrop-blur-sm z-10">
          <p>© {new Date().getFullYear()} Wavora Live. Private Security Gatehouse.</p>
        </footer>
      </div>
    );
  }

  // Render Full Admin Panel
  return (
    <div className="min-h-screen bg-[#070709] text-white flex flex-col font-sans" id="admin-dashboard-app">
      {/* Top Navbar */}
      <header className="px-6 py-4 bg-[#0B0B0F] border-b border-white/10 flex items-center justify-between sticky top-0 z-30 shadow-lg">
        <div className="flex items-center gap-2">
          <button onClick={onBackToMain} className="cursor-pointer focus:outline-none" aria-label="Back to home">
            <Logo hideTagline={true} width={120} height={34} className="h-8 w-auto" />
          </button>
          <div className="h-5 w-[1px] bg-white/15 mx-2" />
          <span className="text-[10px] font-black uppercase tracking-wider bg-purple-500/10 text-purple-400 px-2 py-0.5 rounded border border-purple-500/25">
            Admin Console
          </span>
        </div>

        <div className="flex items-center gap-4">
          {/* Quick utility buttons */}
          <div className="hidden sm:flex items-center gap-2">
            <button
              onClick={() => {
                loadApplications();
                loadSmartLinks();
              }}
              title="Pull latest records from remote database"
              className="px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/20 hover:bg-emerald-500/20 rounded-lg text-[10px] font-bold uppercase tracking-wider text-emerald-300 transition-all cursor-pointer flex items-center gap-1.5"
            >
              <RefreshCw className="h-3 w-3" />
              Sync DB
            </button>
            <button
              onClick={handleAddDemoSubmission}
              title="Spawn a realistic demo application submission"
              className="px-3 py-1.5 bg-purple-500/10 border border-purple-500/20 hover:bg-purple-500/20 rounded-lg text-[10px] font-bold uppercase tracking-wider text-purple-300 transition-all cursor-pointer flex items-center gap-1.5"
            >
              <Sparkles className="h-3 w-3" />
              Demo Inflow
            </button>
            <button
              onClick={handleResetData}
              title="Reset records to seeds"
              className="px-3 py-1.5 bg-white/5 border border-white/10 hover:bg-white/10 rounded-lg text-[10px] font-bold uppercase tracking-wider text-gray-400 hover:text-white transition-all cursor-pointer flex items-center gap-1.5"
            >
              <RefreshCw className="h-3 w-3" />
              Reset Seeds
            </button>
          </div>

          <div className="h-5 w-[1px] bg-white/15 hidden sm:block" />

          {/* User Signout info */}
          <div className="flex items-center gap-3">
            <div className="text-right hidden md:block">
              <span className="text-xs font-bold block text-white">Wavora Curator</span>
              <span className="text-[9px] text-gray-500 font-mono block">admin@g.g</span>
            </div>
            <button
              onClick={handleLogout}
              className="p-2 py-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 hover:text-red-300 border border-red-500/20 rounded-xl text-xs font-bold transition-all flex items-center gap-1 cursor-pointer"
              title="Sign Out"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline text-[10px] uppercase tracking-wider">Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Admin Screen Content */}
      <div className="flex-1 max-w-[1700px] w-full mx-auto p-4 sm:p-6 lg:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Stats Strip at top of main container - Span 12 */}
        <div className="lg:col-span-12 grid grid-cols-2 md:grid-cols-4 gap-4" id="stats-container">
          <div className="bg-[#0B0B0F] border border-white/5 rounded-2xl p-4 flex items-center gap-4 shadow-[0_4px_12px_rgba(0,0,0,0.5)]">
            <div className="p-3 rounded-xl bg-white/5 text-white border border-white/10">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block">Total Inbox</span>
              <span className="text-2xl font-mono font-bold text-white">{totalCount}</span>
            </div>
          </div>

          <div className="bg-[#0B0B0F] border border-white/5 rounded-2xl p-4 flex items-center gap-4 shadow-[0_4px_12px_rgba(0,0,0,0.5)]">
            <div className="p-3 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block">Pending review</span>
              <span className="text-2xl font-mono font-bold text-amber-400">{pendingCount}</span>
            </div>
          </div>

          <div className="bg-[#0B0B0F] border border-white/5 rounded-2xl p-4 flex items-center gap-4 shadow-[0_4px_12px_rgba(0,0,0,0.5)]">
            <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block">Approved slots (Rate)</span>
              <span className="text-2xl font-mono font-bold text-emerald-400">
                {approvedCount} <span className="text-xs text-gray-500 font-sans font-medium">({conversionPercentage}%)</span>
              </span>
            </div>
          </div>

          <div className="bg-[#0B0B0F] border border-white/5 rounded-2xl p-4 flex items-center gap-4 shadow-[0_4px_12px_rgba(0,0,0,0.5)]">
            <div className="p-3 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20">
              <TrendingUp className="h-5 w-5" />
            </div>
            <div>
              <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block">Projected Revenue Pool</span>
              <span className="text-2xl font-mono font-bold text-purple-400">₹{totalProjectedVolume}</span>
            </div>
          </div>
        </div>

        {/* Navigation Tabs bar */}
        <div className="lg:col-span-12 flex flex-wrap gap-1.5 p-1 bg-[#050507] border border-white/5 rounded-xl self-start max-w-5xl shadow-inner mb-2 z-10 w-full md:w-auto">
          <button
            onClick={() => setActiveTab("submissions")}
            className={`flex-1 min-w-[120px] py-2 px-4 rounded-lg text-[10px] font-extrabold uppercase tracking-widest transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 ${
              activeTab === "submissions"
                ? "bg-white text-black font-black shadow-lg"
                : "text-gray-400 hover:text-white"
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            Applications Inbox
            {pendingCount > 0 && (
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 block animate-pulse" />
            )}
          </button>
          <button
            onClick={() => setActiveTab("free-submissions")}
            className={`flex-1 min-w-[120px] py-2 px-3.5 rounded-lg text-[10px] font-extrabold uppercase tracking-widest transition-all duration-200 cursor-pointer flex items-center justify-center gap-1.5 ${
              activeTab === "free-submissions"
                ? "bg-white text-black font-black shadow-lg"
                : "text-[#81818c] hover:text-white"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
            Free distribution ({freeApplications.length})
            {freeApplications.filter(f => f.status === "pending").length > 0 && (
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 block animate-pulse" />
            )}
          </button>
          <button
            onClick={() => setActiveTab("single-releases")}
            className={`flex-1 min-w-[120px] py-2 px-3.5 rounded-lg text-[10px] font-extrabold uppercase tracking-widest transition-all duration-200 cursor-pointer flex items-center justify-center gap-1.5 ${
              activeTab === "single-releases"
                ? "bg-white text-black font-black shadow-lg"
                : "text-gray-400 hover:text-white"
            }`}
          >
            <Music className="h-3.5 w-3.5 text-purple-400" />
            Single Releases ({singleReleases.length})
            {singleReleases.filter(r => r.status === "pending" || r.status === "Live & Transmitting").length > 0 && (
              <span className="w-1.5 h-1.5 rounded-full bg-purple-500 block animate-pulse" />
            )}
          </button>
          <button
            onClick={() => setActiveTab("plans")}
            className={`flex-1 min-w-[120px] py-2 px-3.5 rounded-lg text-[10px] font-extrabold uppercase tracking-widest transition-all duration-200 cursor-pointer flex items-center justify-center gap-1.5 ${
              activeTab === "plans"
                ? "bg-white text-black font-black shadow-lg"
                : "text-gray-400 hover:text-white"
            }`}
          >
            <Layers className="h-3.5 w-3.5 text-emerald-400" />
            Plans & Features ({plansList.filter(p => p.isActive !== false).length}/{plansList.length} Active)
          </button>
          <button
            onClick={() => {
              setActiveTab("smart-links");
              loadSmartLinks();
            }}
            className={`flex-1 min-w-[120px] py-2 px-3.5 rounded-lg text-[10px] font-extrabold uppercase tracking-widest transition-all duration-200 cursor-pointer flex items-center justify-center gap-1.5 ${
              activeTab === "smart-links"
                ? "bg-white text-black font-black shadow-lg"
                : "text-gray-400 hover:text-white"
            }`}
          >
            <Link2 className="h-3.5 w-3.5 text-cyan-400" />
            Smart Links ({smartLinks.length})
          </button>
        </div>

        {activeTab === "submissions" ? (
          <>
            {/* Column 1: Filter bar + Table List - Span 7 */}
            <div className="lg:col-span-7 flex flex-col gap-4 bg-[#0B0B0F] border border-white/10 rounded-2xl p-4 sm:p-5 shadow-[0_15px_30px_rgba(0,0,0,0.4)] overflow-hidden" id="workspace-table-column">
          
          {/* Filters controls panel */}
          <div className="space-y-3 pb-3 border-b border-white/5">
            <div className="flex flex-col sm:flex-row gap-3">
              {/* Search Bar */}
              <div className="relative flex-grow">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
                <input
                  type="text"
                  placeholder="Search artist name, email, brand..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-[#050507] border border-white/5 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-purple-500 focus:border-purple-500 transition-all font-medium placeholder-gray-500"
                />
              </div>

              {/* Status filtering button group */}
              <div className="flex bg-[#050507] p-0.5 rounded-xl border border-white/5 self-start sm:self-auto shrink-0">
                {["all", "pending", "approved", "rejected"].map((st) => (
                  <button
                    key={st}
                    onClick={() => setSelectedStatus(st)}
                    className={`py-1.5 px-3 rounded-lg text-[9px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                      selectedStatus === st 
                        ? "bg-white text-black font-extrabold shadow-sm" 
                        : "text-gray-400 hover:text-white"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {/* Supplementary dropdown tags */}
            <div className="flex flex-wrap items-center gap-2 text-xs text-gray-400 pt-1">
              <div className="flex items-center gap-1 bg-[#050507] border border-white/5 rounded-lg px-2 py-1">
                <Filter className="h-3 w-3 text-purple-400" />
                <span className="text-[10px] font-bold uppercase tracking-wider font-mono text-gray-500 mr-1">Tier:</span>
                <select 
                  value={selectedTier} 
                  onChange={(e) => setSelectedTier(e.target.value)}
                  className="bg-transparent text-[10px] outline-none font-bold text-white border-none p-0 pr-4 cursor-pointer uppercase"
                >
                  <option value="all" className="bg-[#070709] text-white">All Plans</option>
                  <option value="basic" className="bg-[#070709] text-white">Basic</option>
                  <option value="pro" className="bg-[#070709] text-white">Pro Artist</option>
                  <option value="elite" className="bg-[#070709] text-white">Elite Label</option>
                </select>
              </div>

              <div className="flex items-center gap-1 bg-[#050507] border border-white/5 rounded-lg px-2 py-1">
                <CreditCard className="h-3 w-3 text-cyan-400" />
                <span className="text-[10px] font-bold uppercase tracking-wider font-mono text-gray-500 mr-1">Term:</span>
                <select 
                  value={selectedPeriod} 
                  onChange={(e) => setSelectedPeriod(e.target.value)}
                  className="bg-transparent text-[10px] outline-none font-bold text-white border-none p-0 pr-4 cursor-pointer uppercase"
                >
                  <option value="all" className="bg-[#070709] text-white">All billings</option>
                  <option value="annual" className="bg-[#070709] text-white">Annual</option>
                  <option value="monthly" className="bg-[#070709] text-white">Monthly</option>
                </select>
              </div>

              {/* Reset filter button */}
              {(searchQuery !== "" || selectedTier !== "all" || selectedStatus !== "all" || selectedPeriod !== "all") && (
                <button
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedTier("all");
                    setSelectedStatus("all");
                    setSelectedPeriod("all");
                  }}
                  className="text-[10px] text-purple-400 font-bold uppercase hover:underline cursor-pointer py-1 block"
                >
                  Clear Filters
                </button>
              )}
            </div>
          </div>

          {/* Table Container */}
          <div className="flex-grow overflow-x-auto min-h-[350px]">
            <table className="w-full text-left border-collapse" id="admin-applicants-table">
              <thead>
                <tr className="border-b border-white/5 text-[9px] text-gray-400 uppercase tracking-wider font-mono">
                  <th 
                    className="py-3 px-2 cursor-pointer font-bold hover:text-white transition-colors"
                    onClick={() => toggleSort("name")}
                  >
                    <div className="flex items-center gap-1">
                      Artist / Project {sortBy === "name" && <ArrowUpDown className="h-2.5 w-2.5 text-purple-400" />}
                    </div>
                  </th>
                  <th 
                    className="py-3 px-2 cursor-pointer font-bold hover:text-white transition-colors"
                    onClick={() => toggleSort("plan")}
                  >
                    <div className="flex items-center gap-1">
                      Tier {sortBy === "plan" && <ArrowUpDown className="h-2.5 w-2.5 text-purple-400" />}
                    </div>
                  </th>
                  <th 
                    className="py-3 px-2 cursor-pointer font-bold hover:text-white transition-colors"
                    onClick={() => toggleSort("date")}
                  >
                    <div className="flex items-center gap-1">
                      Submitted {sortBy === "date" && <ArrowUpDown className="h-2.5 w-2.5 text-purple-400" />}
                    </div>
                  </th>
                  <th className="py-3 px-2 font-bold text-center">Status</th>
                  <th className="py-3 px-2 text-right font-bold">Price</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.03]">
                {filteredApps.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-gray-500 font-medium">
                      <div className="space-y-2 max-w-xs mx-auto">
                        <p className="text-sm font-bold text-white text-opacity-80">No results found</p>
                        <p className="text-xs">Adjust your search parameters or query keywords to locate records.</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredApps.map((app) => {
                    const isSelected = selectedApp && selectedApp.id === app.id;
                    return (
                      <tr
                        key={app.id}
                        onClick={() => setSelectedApp(app)}
                        className={`group cursor-pointer transition-colors text-xs hover:bg-white/[0.02] ${
                          isSelected ? "bg-white/[0.04]" : ""
                        }`}
                      >
                        {/* Name column */}
                        <td className="py-3.5 px-2">
                          <div className="font-bold text-white group-hover:text-purple-400 transition-colors">
                            {app.stageName || "Unnamed Artist"}
                          </div>
                          <div className="text-[10px] text-gray-400 mt-0.5 font-medium flex items-center gap-1">
                            <span>{app.fullName}</span>
                          </div>
                        </td>

                        {/* Plan column */}
                        <td className="py-3.5 px-2">
                          <div className="flex flex-col gap-1 items-start">
                            {(() => {
                              const planStr = app.plan || "";
                              const isSingle = planStr.endsWith("_single") || planStr.includes("single");
                              const cleanPlan = planStr.replace("_single", "");
                              return (
                                <>
                                  <span className={`text-[9px] font-black tracking-wider uppercase px-1.5 py-0.5 rounded ${getPlanBadge(cleanPlan)}`}>
                                    {cleanPlan}
                                  </span>
                                  <span className="text-[9px] text-gray-500 font-mono">
                                    {isSingle ? "Single" : (app.isAnnual ? "Annual" : "Monthly")}
                                  </span>
                                </>
                              );
                            })()}
                          </div>
                        </td>

                        {/* Submitted column */}
                        <td className="py-3.5 px-2 text-gray-400 font-mono text-[10px]">
                          {formatDate(app.date)}
                        </td>

                        {/* Status badge column */}
                        <td className="py-3.5 px-2 text-center">
                          <span className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${getStatusBadge(app.status)}`}>
                            {app.status}
                          </span>
                        </td>

                        {/* Price amount column */}
                        <td className="py-3.5 px-2 text-right font-mono font-semibold text-white">
                          ₹{getAppPrice(app)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Quick list action footer count */}
          <div className="pt-3 border-t border-white/5 flex items-center justify-between text-[10px] text-gray-500 font-mono">
            <span>Showing {filteredApps.length} of {totalCount} total applications</span>
          </div>
        </div>

        {/* Column 2: Selected Application Details Panel - Span 5 or Full Screen Modal */}
        <div className={
          isFullScreenDetails 
            ? "fixed inset-0 z-[100] p-4 sm:p-8 lg:p-10 bg-[#07070A]/98 backdrop-blur-2xl overflow-y-auto overscroll-contain flex flex-col justify-between w-full h-[100dvh] shadow-2xl"
            : "lg:col-span-5 bg-[#0B0B0F] border border-white/10 rounded-2xl p-4 sm:p-5 lg:p-6 shadow-[0_15px_30px_rgba(0,0,0,0.4)] flex flex-col justify-between"
        } id="selected-application-detail-card">
          {selectedApp ? (
            <div className="flex flex-col h-full justify-between gap-6 max-w-5xl mx-auto w-full">
              
              {/* Card top branding/header */}
              <div className="space-y-4">
                <div className={`flex items-start justify-between gap-2 pb-3 border-b border-white/5 ${isFullScreenDetails ? "sticky top-0 z-20 bg-[#07070A]/95 backdrop-blur-md -mx-4 px-4 sm:-mx-8 sm:px-8 pt-2" : ""}`}>
                  <div className="space-y-1 min-w-0">
                    <span className="text-[9px] font-mono tracking-widest text-gray-500 uppercase block">Application File</span>
                    <h3 className="text-base font-extrabold text-white tracking-tight uppercase truncate">
                      {selectedApp.stageName}
                    </h3>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => setIsFullScreenDetails(!isFullScreenDetails)}
                      className="px-2.5 py-1.5 bg-purple-500/10 hover:bg-purple-500/20 text-purple-300 border border-purple-500/20 rounded-lg text-[10px] font-extrabold uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1"
                      title={isFullScreenDetails ? "Exit Full Screen" : "Expand Full Screen on Desktop/Laptop"}
                    >
                      {isFullScreenDetails ? (
                        <>
                          <Minimize2 className="h-3.5 w-3.5 text-purple-400" />
                          Exit Full Screen
                        </>
                      ) : (
                        <>
                          <Maximize2 className="h-3.5 w-3.5 text-purple-400" />
                          Full Screen View
                        </>
                      )}
                    </button>
                    <button
                      onClick={() => deleteApp(selectedApp.id)}
                      className="p-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 hover:border-red-500/30 rounded-lg transition-colors cursor-pointer"
                      title="Permanently remove application"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Grid details block */}
                <div className="grid grid-cols-2 gap-4 text-xs bg-[#050507]/40 p-4 border border-white/5 rounded-xl">
                  <div className="space-y-1">
                    <span className="text-[9px] font-bold text-gray-500 uppercase tracking-widest font-mono block">Real Name</span>
                    <div className="flex items-center gap-1.5 text-white font-medium">
                      <User className="h-3 w-3 text-purple-400" />
                      {selectedApp.fullName}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[9px] font-bold text-gray-500 uppercase tracking-widest font-mono block">Selected Plan</span>
                    <div>
                      {(() => {
                        const planStr = selectedApp.plan || "";
                        const isSingle = planStr.endsWith("_single") || planStr.includes("single");
                        const cleanPlan = planStr.replace("_single", "");
                        let cycleText = selectedApp.isAnnual ? "Year" : "Month";
                        if (isSingle) cycleText = "One-time Release";
                        return (
                          <>
                            <span className={`text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded ${getPlanBadge(cleanPlan)}`}>
                              {cleanPlan}
                            </span>
                            <span className="text-gray-400 text-[10px] block mt-0.5 font-mono">
                              ₹{getAppPrice(selectedApp)} / {cycleText}
                            </span>
                          </>
                        );
                      })()}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[9px] font-bold text-gray-500 uppercase tracking-widest font-mono block">Email ID</span>
                    <a 
                      href={`mailto:${selectedApp.email}`} 
                      className="flex items-center gap-1.5 text-purple-400 hover:underline font-mono truncate font-medium"
                    >
                      <Mail className="h-3 w-3 text-purple-400 flex-shrink-0" />
                      {selectedApp.email}
                    </a>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[9px] font-bold text-gray-500 uppercase tracking-widest font-mono block">Contact Phone</span>
                    <a 
                      href={`tel:${selectedApp.contactNumber}`} 
                      className="flex items-center gap-1.5 text-cyan-400 hover:underline font-mono font-medium"
                    >
                      <Phone className="h-3 w-3 text-cyan-400 flex-shrink-0" />
                      {selectedApp.contactNumber}
                    </a>
                  </div>

                  <div className="space-y-1 col-span-2 pt-2 border-t border-white/[0.03] grid grid-cols-2 gap-2">
                    <div>
                      <span className="text-[9px] font-bold text-gray-500 uppercase tracking-widest font-mono block">Acquisition Referral</span>
                      <span className="text-gray-300 font-medium font-mono text-[10px]">{selectedApp.referral || "Direct Traffic"}</span>
                    </div>
                    <div>
                      <span className="text-[9px] font-bold text-gray-500 uppercase tracking-widest font-mono block">Submission Date</span>
                      <span className="text-gray-300 font-medium font-mono text-[10px]">{formatDate(selectedApp.date)}</span>
                    </div>
                  </div>
                </div>

                {/* Payment Screenshot zone */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest flex items-center gap-1.5 font-mono">
                      <span>UPI Verification Proof</span>
                    </label>
                    <span className="text-[9px] text-gray-500 font-mono font-medium">To: damnsingh@fam</span>
                  </div>

                  {selectedApp.receipt && selectedApp.receipt !== "pdf" && selectedApp.receipt.startsWith("data:") ? (
                    // Real dynamic uploaded payment receipt screenshot zoom
                    <div className="relative border border-white/10 rounded-xl overflow-hidden bg-[#050507] hover:border-purple-500/20 transition-all group/screenshot shadow-lg max-h-[220px] flex items-center justify-center">
                      <img 
                        src={selectedApp.receipt} 
                        alt="Payment Receipt Screenshot uploaded by artist" 
                        referrerPolicy="no-referrer"
                        className="w-full h-auto object-contain max-h-[220px]"
                      />
                      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover/screenshot:opacity-100 transition-opacity flex items-center justify-center gap-2">
                        <a 
                          href={selectedApp.receipt} 
                          target="_blank" 
                          rel="noreferrer" 
                          className="px-3 py-1.5 bg-neutral-900 border border-white/10 hover:bg-neutral-800 rounded-lg text-[10px] font-bold text-white uppercase tracking-wider flex items-center gap-1 cursor-pointer"
                        >
                          <ExternalLink className="h-3 w-3" />
                          View Full Size
                        </a>
                      </div>
                    </div>
                  ) : (
                    // Generate a high fidelity beautiful legal invoice screenshot fallback because of demo seeds / mock files
                    <div className="p-4 rounded-xl bg-gradient-to-br from-neutral-950 to-[#0c0c11] border border-white/5 relative overflow-hidden font-mono text-[10px] text-gray-400 space-y-2 max-h-[225px] select-all shadow-inner">
                      <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 blur-3xl pointer-events-none" />
                      
                      {/* Header block of virtual voucher */}
                      <div className="flex justify-between items-start border-b border-white/5 pb-2 text-[9px] text-gray-500 font-bold">
                        <span>BHIM UPI TRANSACTION VOUCHER</span>
                        <span className="text-emerald-400">SUCCESSFUL</span>
                      </div>

                      {/* Content block */}
                      <div className="space-y-1 py-1 text-[9px] leading-tight">
                        <div className="flex justify-between">
                          <span>Merchant UPI ID:</span>
                          <span className="text-white">damnsingh@fam</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Remitter Name:</span>
                          <span className="text-white">{selectedApp.fullName}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Remitter Email:</span>
                          <span className="text-white">{selectedApp.email}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Transaction ID:</span>
                          <span className="text-white text-opacity-80">WVR-{selectedApp.id?.toUpperCase() || "948A71F"}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Reference Bank No:</span>
                          <span className="text-white">612948520{selectedApp.id?.slice(-3) || "811"}</span>
                        </div>
                      </div>

                      <div className="border-t border-dashed border-white/10 my-2 pt-2 flex justify-between items-baseline">
                        <span className="text-[9px] text-gray-500 font-extrabold uppercase">Paid Amount</span>
                        <div className="flex items-baseline gap-0.5 text-emerald-400 font-extrabold text-xs">
                          <span>₹{getAppPrice(selectedApp)}</span>
                          <span className="text-[8px] text-gray-400 uppercase">INR</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Status Action Workflow controls */}
              <div className="space-y-3 pt-4 border-t border-white/5">
                <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest font-mono block">Onboarding Workflow Actions</span>
                
                {selectedApp.status === "pending" ? (
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={() => updateStatus(selectedApp.id, "approved")}
                      className="py-3 px-4 bg-emerald-500 hover:bg-emerald-600 transition-colors rounded-xl text-black font-extrabold text-[10px] uppercase tracking-widest flex items-center justify-center gap-1.5 cursor-pointer shadow-[0_4px_15px_rgba(16,185,129,0.15)]"
                    >
                      <Check className="h-4 w-4" />
                      Approve & Slot
                    </button>
                    <button
                      onClick={() => updateStatus(selectedApp.id, "rejected")}
                      className="py-3 px-4 bg-red-500/10 hover:bg-red-500/25 border border-red-500/20 text-red-400 hover:text-red-300 transition-colors rounded-xl text-[10px] font-extrabold uppercase tracking-widest flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                      Decline Application
                    </button>
                  </div>
                ) : (
                  <div className="p-3.5 rounded-xl bg-white/[0.02] border border-white/5 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                        selectedApp.status === "approved" ? "bg-emerald-500/10 text-emerald-400" : "bg-rose-500/10 text-rose-400"
                      }`}>
                        {selectedApp.status === "approved" ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-white capitalize">Onboarding status: {selectedApp.status}</h4>
                        <p className="text-[9px] text-gray-500 mt-0.5">Updated in local curation database.</p>
                      </div>
                    </div>
                    <button
                      onClick={() => updateStatus(selectedApp.id, "pending")}
                      className="px-2.5 py-1.5 bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white transition-all rounded-lg text-[9px] font-extrabold uppercase tracking-widest cursor-pointer border border-white/5"
                    >
                      Re-review
                    </button>
                  </div>
                )}
              </div>

            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center p-8 text-gray-500">
              <div className="w-12 h-12 bg-white/5 border border-white/5 text-gray-600 rounded-full flex items-center justify-center mb-3">
                <ShieldCheck className="h-6 w-6 text-gray-600" />
              </div>
              <p className="text-sm font-bold text-white text-opacity-80">Select an application</p>
              <p className="text-xs max-w-[220px] mx-auto mt-1 leading-relaxed">
                Choose an application file from the left ledger list to investigate details, UPI receipt vouchers, and verify the tier.
              </p>
            </div>
          )}
        </div>
        </>
        ) : activeTab === "free-submissions" ? (
          <>
            {/* Free Applications Inbox columns layout */}
            <div className="lg:col-span-12 xl:col-span-7 flex flex-col gap-4 bg-[#0B0B0F] border border-white/10 rounded-2xl p-4 sm:p-5 shadow-[0_15px_30px_rgba(0,0,0,0.4)] overflow-hidden" id="free-workspace-table-column">
              <div className="space-y-3 pb-3 border-b border-white/5">
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-grow">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
                    <input
                      type="text"
                      placeholder="Search artist name, real name, email, socials..."
                      value={searchFreeQuery}
                      onChange={(e) => setSearchFreeQuery(e.target.value)}
                      className="w-full bg-[#050507] border border-white/5 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-purple-500 focus:border-purple-500 transition-all font-medium placeholder-gray-500"
                    />
                  </div>
                  <div className="flex bg-[#050507] p-0.5 rounded-xl border border-white/5 self-start sm:self-auto shrink-0 font-sans">
                    {["all", "pending", "approved", "rejected"].map((st) => (
                      <button
                        key={st}
                        onClick={() => setSelectedFreeStatus(st)}
                        className={`py-1.5 px-3 rounded-lg text-[9px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                          selectedFreeStatus === st 
                            ? "bg-white text-black font-extrabold shadow-sm" 
                            : "text-gray-400 hover:text-white"
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Free Submissions List Container */}
              <div className="overflow-y-auto max-h-[600px] flex-1 space-y-2 pr-1 custom-scrollbar">
                {filteredFreeApps.length === 0 ? (
                  <div className="py-12 text-center text-gray-500 font-sans">
                    <AlertCircle className="h-8 w-8 mx-auto text-gray-600 mb-2" />
                    <p className="text-xs font-bold text-white/50">No free applications match search criteria.</p>
                  </div>
                ) : (
                  filteredFreeApps.map((item) => {
                    const isSelected = selectedFreeApp?.id === item.id;
                    return (
                      <div
                        key={item.id}
                        onClick={() => setSelectedFreeApp(item)}
                        className={`p-3.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-4 ${
                          isSelected
                            ? "bg-emerald-500/5 border-emerald-500/30 shadow-lg"
                            : "bg-[#070709]/45 border-white/5 hover:border-white/10"
                        }`}
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-extrabold text-xs text-white truncate max-w-[150px]">
                              {item.artistName}
                            </span>
                            <span className="text-[9px] text-gray-505 font-medium truncate max-w-[120px]">
                              ({item.realName})
                            </span>
                            <span className={`text-[8px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded shrink-0 ${
                              item.status === "approved"
                                ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                                : item.status === "rejected"
                                ? "bg-red-500/10 text-red-400 border border-red-500/20"
                                : "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                            }`}>
                              {item.status}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-[10px] text-gray-400 min-w-0">
                            <span className="truncate max-w-[160px] font-mono">{item.email}</span>
                            <span className="w-1 h-1 rounded-full bg-white/10 shrink-0" />
                            <span className="text-gray-500 text-[9px]">{item.instagramId}</span>
                          </div>
                        </div>

                        {/* Date badge */}
                        <div className="text-right shrink-0">
                          <span className="text-[9px] text-gray-500 font-mono block">
                            {new Date(item.date || item.created_at).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                            })}
                          </span>
                          <span className="text-[8px] text-emerald-400/80 font-bold block mt-0.5 uppercase tracking-wider">
                            70% Tier
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Column 2: Free Application details panel - Span 5 */}
            <div className="lg:col-span-12 xl:col-span-5 bg-[#0B0B0F] border border-white/10 rounded-2xl p-5 shadow-[0_15px_30px_rgba(0,0,0,0.4)] flex flex-col h-full min-h-[500px]" id="free-workspace-detail-column">
              {selectedFreeApp ? (
                <div className="flex-1 flex flex-col justify-between h-full space-y-6">
                  <div className="space-y-5">
                    {/* Header profile title block */}
                    <div className="flex items-center justify-between border-b border-white/5 pb-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-black text-white uppercase tracking-wider">{selectedFreeApp.artistName}</h3>
                          <span className="text-[9px] bg-emerald-500/10 text-emerald-400 font-bold px-1.5 py-0.5 rounded border border-emerald-500/25">Free Plan</span>
                        </div>
                        <p className="text-[10px] text-gray-400 font-medium tracking-normal mt-0.5">Real Identity: {selectedFreeApp.realName}</p>
                      </div>

                      <button
                        onClick={() => deleteFreeApp(selectedFreeApp.id)}
                        className="p-2 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 hover:text-red-300 transition-colors rounded-xl cursor-pointer"
                        title="Discard record"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    {/* Meta info checklist grids */}
                    <div className="bg-[#050507] rounded-2xl border border-white/5 p-4 space-y-3 font-sans">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-0.5">
                          <span className="text-[8px] text-gray-500 uppercase tracking-widest block font-mono">Email Contact</span>
                          <span className="text-xs font-semibold text-white select-all block break-words">{selectedFreeApp.email}</span>
                        </div>
                        <div className="space-y-0.5">
                          <span className="text-[8px] text-gray-500 uppercase tracking-widest block font-mono">Mobile (WhatsApp)</span>
                          <span className="text-xs font-semibold text-white block">{selectedFreeApp.contactNumber}</span>
                        </div>
                      </div>

                      <div className="h-[1px] w-full bg-white/5" />

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-0.5">
                          <span className="text-[8px] text-gray-500 uppercase tracking-widest block font-mono">Instagram ID</span>
                          <a
                            href={`https://instagram.com/${selectedFreeApp.instagramId.replace("@", "")}`}
                            target="_blank"
                            referrerPolicy="no-referrer"
                            rel="noreferrer"
                            className="text-xs font-semibold text-pink-400 hover:text-pink-300 flex items-center gap-1 group"
                          >
                            <span>{selectedFreeApp.instagramId}</span>
                            <ExternalLink className="h-3 w-3 opacity-50 group-hover:opacity-100 transition-opacity" />
                          </a>
                        </div>
                        <div className="space-y-0.5">
                          <span className="text-[8px] text-gray-500 uppercase tracking-widest block font-mono">YouTube Channel</span>
                          {selectedFreeApp.youtubeChannel ? (
                            <a
                              href={selectedFreeApp.youtubeChannel.startsWith("http") ? selectedFreeApp.youtubeChannel : `https://${selectedFreeApp.youtubeChannel}`}
                              target="_blank"
                              referrerPolicy="no-referrer"
                              rel="noreferrer"
                              className="text-xs font-semibold text-red-400 hover:text-red-300 flex items-center gap-1 group"
                            >
                              <span className="truncate max-w-[120px]">Visit Channel</span>
                              <ExternalLink className="h-3 w-3 opacity-50 group-hover:opacity-100 transition-opacity shrink-0" />
                            </a>
                          ) : (
                            <span className="text-xs text-neutral-500 block">Not Provided</span>
                          )}
                        </div>
                      </div>

                      {selectedFreeApp.spotifyId && (
                        <>
                          <div className="h-[1px] w-full bg-white/5" />
                          <div className="space-y-0.5">
                            <span className="text-[8px] text-gray-500 uppercase tracking-widest block font-mono">Spotify Artist Catalog</span>
                            <a
                              href={selectedFreeApp.spotifyId.startsWith("http") ? selectedFreeApp.spotifyId : `https://open.spotify.com/artist/${selectedFreeApp.spotifyId}`}
                              target="_blank"
                              referrerPolicy="no-referrer"
                              rel="noreferrer"
                              className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 flex items-center gap-1 group"
                            >
                              <span className="truncate max-w-[260px]">{selectedFreeApp.spotifyId}</span>
                              <ExternalLink className="h-3 w-3 opacity-50 group-hover:opacity-100 transition-opacity shrink-0" />
                            </a>
                          </div>
                        </>
                      )}
                    </div>

                    {/* Why free question essay */}
                    <div className="space-y-1 bg-[#050507] p-3.5 rounded-xl border border-white/5 min-h-[105px]">
                      <span className="text-[8.5px] font-bold text-gray-500 uppercase tracking-wider block font-mono">Why do they want free distribution tier?</span>
                      <p className="text-xs text-gray-300 leading-relaxed font-normal whitespace-pre-wrap italic">
                        "{selectedFreeApp.whyFree || "No special explanation was provided by the applicant."}"
                      </p>
                    </div>
                  </div>

                  {/* Actions Workflows */}
                  <div className="space-y-3 pt-4 border-t border-white/5">
                    <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest font-mono block">Onboarding Workflow Actions</span>

                    {selectedFreeApp.status === "pending" ? (
                      <div className="grid grid-cols-2 gap-3 font-sans">
                        <button
                          onClick={() => updateFreeStatus(selectedFreeApp.id, "approved")}
                          className="py-3 px-4 bg-emerald-500 hover:bg-emerald-600 transition-colors rounded-xl text-black font-extrabold text-[10px] uppercase tracking-widest flex items-center justify-center gap-1.5 cursor-pointer shadow-[0_4px_15px_rgba(16,185,129,0.15)]"
                        >
                          <Check className="h-4 w-4" />
                          Approve Onboarding
                        </button>
                        <button
                          onClick={() => updateFreeStatus(selectedFreeApp.id, "rejected")}
                          className="py-3 px-4 bg-red-500/10 hover:bg-red-500/25 border border-red-500/20 text-red-400 hover:text-red-300 transition-colors rounded-xl text-[10px] font-extrabold uppercase tracking-widest flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <X className="h-4 w-4" />
                          Reject / Decline
                        </button>
                      </div>
                    ) : (
                      <div className="p-3.5 rounded-xl bg-white/[0.02] border border-white/5 flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                            selectedFreeApp.status === "approved" ? "bg-emerald-500/10 text-emerald-400" : "bg-rose-500/10 text-rose-400"
                          }`}>
                            {selectedFreeApp.status === "approved" ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                          </div>
                          <div>
                            <h4 className="text-xs font-bold text-white capitalize">Onboarding status: {selectedFreeApp.status}</h4>
                            <p className="text-[9px] text-gray-505 mt-0.5">Updated in free curation ledger.</p>
                          </div>
                        </div>
                        <button
                          onClick={() => updateFreeStatus(selectedFreeApp.id, "pending")}
                          className="px-2.5 py-1.5 bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white transition-all rounded-lg text-[9px] font-extrabold uppercase tracking-widest cursor-pointer border border-white/5"
                        >
                          Re-review
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center p-8 text-gray-500">
                  <div className="w-12 h-12 bg-white/5 border border-white/5 text-gray-600 rounded-full flex items-center justify-center mb-3">
                    <Sparkles className="h-6 w-6 text-gray-600 animate-pulse" />
                  </div>
                  <p className="text-sm font-bold text-white text-opacity-80">Select a free application</p>
                  <p className="text-xs max-w-[220px] mx-auto mt-1 leading-relaxed">
                    Identify candidates from the list to view social reach, YouTube portfolio, Spotify identifiers, and verify why they want to distribute with Wavora.
                  </p>
                </div>
              )}
            </div>
          </>
        ) : activeTab === "single-releases" ? (
          <>
            {/* Column 1: Releases List - Span 7 */}
            <div className="lg:col-span-12 xl:col-span-7 flex flex-col gap-4 bg-[#0B0B0F] border border-white/10 rounded-2xl p-4 sm:p-5 shadow-[0_15px_30px_rgba(0,0,0,0.4)] overflow-hidden" id="single-releases-table-column">
              <div className="space-y-3 pb-3 border-b border-white/5">
                <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between animate-fadeIn">
                  <div className="relative flex-grow">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
                    <input
                      type="text"
                      placeholder="Search title, artist, featured, genre, license type..."
                      value={searchSingleQuery}
                      onChange={(e) => setSearchSingleQuery(e.target.value)}
                      className="w-full bg-[#050507] border border-white/5 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-purple-500 focus:border-purple-500 transition-all font-medium placeholder-gray-500"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <div className="flex bg-[#050507] p-0.5 rounded-xl border border-white/5 font-sans">
                      {["all", "pending", "Live & Transmitting", "rejected"].map((st) => (
                        <button
                          key={st}
                          onClick={() => setSelectedSingleStatus(st)}
                          className={`py-1.5 px-2.5 rounded-lg text-[9px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                            selectedSingleStatus === st 
                              ? "bg-white text-black font-extrabold shadow-sm" 
                              : "text-gray-400 hover:text-white"
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>

                    <button
                      onClick={() => setShowSqlSetup(!showSqlSetup)}
                      className={`py-2 px-3 rounded-xl text-[9px] font-bold uppercase tracking-widest border transition-all cursor-pointer flex items-center gap-1 ${
                        showSqlSetup 
                          ? "bg-purple-500 text-black border-purple-500 font-extrabold shadow-[0_4px_12px_rgba(168,85,247,0.3)]"
                          : "bg-purple-500/5 hover:bg-purple-500/15 border-purple-500/15 text-purple-400"
                      }`}
                      title="Get complete SQL schema for Supabase integration"
                    >
                      <Layers className="h-3.5 w-3.5" />
                      SQL Setup
                    </button>
                  </div>
                </div>

                {/* Copiable setup instructions and code block */}
                {showSqlSetup && (
                  <div className="p-4 bg-purple-950/15 border border-purple-500/25 rounded-2xl space-y-3 animate-slideDown">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-purple-400 block animate-pulse" />
                        <h4 className="text-[10px] uppercase font-black tracking-widest text-purple-300 font-mono">
                          Supabase Schema Script Config
                        </h4>
                      </div>
                      <button
                        onClick={copySqlToClipboard}
                        className="py-1 px-2.5 bg-purple-500 hover:bg-purple-600 text-black font-extrabold text-[9px] uppercase tracking-widest rounded-md cursor-pointer transition-colors flex items-center gap-1 shadow"
                      >
                        {copiedSql ? (
                          <>
                            <Check className="h-3 w-3" /> Copied!
                          </>
                        ) : (
                          <>
                            <Download className="h-3 w-3" /> Copy SQL Code
                          </>
                        )}
                      </button>
                    </div>

                    <p className="text-[10px] text-gray-300 leading-normal font-sans">
                      Copy this verified PG-compatible SQL into your **Supabase Dashboard SQL Editor** to create correct structured database tables, asset distribution buckets, and RLS policies. It resolves the `price DEFAULT 0` column data-type syntax error and allows WAV/JPG downloads.
                    </p>

                    <div className="relative">
                      <pre className="p-3 bg-black/60 border border-white/5 rounded-xl font-mono text-[9px] text-purple-300 overflow-x-auto max-h-[160px] leading-normal whitespace-pre scrollbar-thin select-all">
                        {SUPABASE_SQL_CODE}
                      </pre>
                    </div>
                  </div>
                )}
              </div>

              {/* List items */}
              <div className="flex-1 overflow-y-auto max-h-[580px] pr-1.5 space-y-2.5" id="single-releases-layout-list">
                {filteredSingleReleases.length === 0 ? (
                  <div className="py-12 text-center text-xs text-gray-500 font-mono">
                    No single releases found matching constraints.
                  </div>
                ) : (
                  filteredSingleReleases.map((release) => {
                    const isSelected = selectedSingleRelease && selectedSingleRelease.id === release.id;
                    return (
                      <div
                        key={release.id}
                        onClick={() => setSelectedSingleRelease(release)}
                        className={`p-4 rounded-xl border transition-all duration-150 cursor-pointer flex items-center justify-between gap-4 ${
                          isSelected
                            ? "bg-purple-500/10 border-purple-500/45 shadow-[0_4px_12px_rgba(168,85,247,0.15)]"
                            : "bg-[#050507]/40 border-white/5 hover:border-white/15"
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                            isSelected ? "bg-purple-500/20 text-purple-400" : "bg-white/5 text-gray-400"
                          }`}>
                            <Music className="h-4.5 w-4.5" />
                          </div>
                          <div className="min-w-0">
                            <h4 className="text-xs font-bold text-white truncate">{release.title}</h4>
                            <p className="text-[10px] text-gray-400 truncate mt-0.5">
                              by <span className="font-semibold text-gray-300">{release.artist}</span>
                              {release.featured_artists && (
                                <span className="text-gray-500 font-normal"> (feat. {release.featured_artists})</span>
                              )}
                            </p>
                            <div className="flex flex-wrap gap-1.5 mt-1.5">
                              <span className="text-[8px] bg-white/5 text-gray-400 px-1.5 py-0.5 rounded font-mono">
                                {release.genre}
                              </span>
                              {release.license_type && (
                                <span className="text-[8px] bg-purple-500/5 text-purple-400 border border-purple-500/10 px-1.5 py-0.5 rounded font-mono uppercase">
                                  {release.license_type}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Status badge */}
                        <div className="text-right shrink-0">
                          <span className={`inline-block text-[8px] font-black uppercase tracking-widest px-2 py-1 rounded-full font-mono ${
                            release.status === "approved" || release.status === "Live & Transmitting"
                              ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                              : release.status === "rejected"
                              ? "bg-rose-500/10 text-rose-400 border border-rose-500/20"
                              : "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                          }`}>
                            {release.status}
                          </span>
                          <span className="text-[8px] text-gray-500 block font-mono mt-1">
                            {release.release_date || "No release date"}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Column 2: Details Display - Span 5 or Full Screen Modal */}
            <div className={
              isFullScreenDetails
                ? "fixed inset-0 z-[100] p-4 sm:p-8 lg:p-10 bg-[#07070A]/98 backdrop-blur-2xl overflow-y-auto overscroll-contain flex flex-col justify-between w-full h-[100dvh] shadow-2xl"
                : "lg:col-span-12 xl:col-span-5 bg-[#0B0B0F] border border-white/10 rounded-2xl p-4 sm:p-5 shadow-[0_15px_30px_rgba(0,0,0,0.4)] flex flex-col h-full min-h-[500px]"
            } id="single-release-detail-column">
              {selectedSingleRelease ? (
                <div className="flex-1 flex flex-col justify-between h-full space-y-6 max-w-5xl mx-auto w-full">
                  <div className="space-y-5">
                    {/* Header title */}
                    <div className={`flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 border-b border-white/5 pb-4 ${isFullScreenDetails ? "sticky top-0 z-20 bg-[#07070A]/95 backdrop-blur-md -mx-4 px-4 sm:-mx-8 sm:px-8 pt-2" : ""}`}>
                      <div className="min-w-0 pr-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-sm font-black text-white uppercase tracking-wider truncate max-w-[200px]">{selectedSingleRelease.title}</h3>
                          <span className="text-[9px] bg-purple-500/10 text-purple-400 font-bold px-1.5 py-0.5 rounded border border-purple-500/25 shrink-0">Single release</span>
                        </div>
                        <p className="text-[10px] text-gray-400 font-medium tracking-normal mt-0.5 truncate">
                          Primary Artist ID/Role: {selectedSingleRelease.artist}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => setIsFullScreenDetails(!isFullScreenDetails)}
                          className="px-2.5 py-1.5 bg-purple-500/10 hover:bg-purple-500/20 text-purple-300 border border-purple-500/20 rounded-lg text-[10px] font-extrabold uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1"
                          title={isFullScreenDetails ? "Exit Full Screen" : "Expand Full Screen on Desktop/Laptop"}
                        >
                          {isFullScreenDetails ? (
                            <>
                              <Minimize2 className="h-3.5 w-3.5 text-purple-400" />
                              Exit Full Screen
                            </>
                          ) : (
                            <>
                              <Maximize2 className="h-3.5 w-3.5 text-purple-400" />
                              Full Screen View
                            </>
                          )}
                        </button>
                        <button
                          onClick={() => copyReleaseDetailsToClipboard(selectedSingleRelease)}
                          className={`px-2.5 py-1.5 text-[9px] uppercase font-bold tracking-wider rounded-xl transition-all cursor-pointer flex items-center gap-1 border ${
                            copiedReleaseText
                              ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-400 font-extrabold"
                              : "bg-purple-500/10 hover:bg-purple-500/20 border-purple-500/20 text-purple-400"
                          }`}
                          title="Copy everything to clipboard"
                        >
                          <Copy className="h-3 w-3" />
                          {copiedReleaseText ? "Copied All!" : "Copy"}
                        </button>

                        <button
                          onClick={() => {
                            if (confirm("Delete this single release distribution file permanently?")) {
                              deleteSingleRelease(selectedSingleRelease.id);
                            }
                          }}
                          className="p-2 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 hover:text-red-300 transition-colors rounded-xl cursor-pointer"
                          title="Delete Release permanently"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Metadata checklist */}
                    <div className="bg-[#050507] rounded-2xl border border-white/5 p-4 space-y-3 font-sans">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-0.5">
                          <span className="text-[8px] text-gray-500 uppercase tracking-widest block font-mono">Primary Genre</span>
                          <span className="text-xs font-semibold text-white block truncate">{selectedSingleRelease.genre?.split(" - ")[0] || selectedSingleRelease.genre || "not specified"}</span>
                        </div>
                        <div className="space-y-0.5">
                          <span className="text-[8px] text-purple-400 uppercase tracking-widest block font-mono font-bold">Sub-Genre</span>
                          <span className="text-xs font-semibold text-purple-300 block truncate">{selectedSingleRelease.sub_genre || selectedSingleRelease.genre?.split(" - ")[1] || "None specified"}</span>
                        </div>
                      </div>

                      <div className="h-[1px] w-full bg-white/5" />

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-0.5">
                          <span className="text-[8px] text-gray-500 uppercase tracking-widest block font-mono">Composer</span>
                          <span className="text-xs font-semibold text-white block truncate">{selectedSingleRelease.composer || "N/A"}</span>
                        </div>
                        <div className="space-y-0.5">
                          <span className="text-[8px] text-gray-500 uppercase tracking-widest block font-mono">Lyricist</span>
                          <span className="text-xs font-semibold text-white block truncate">{selectedSingleRelease.lyricist || "N/A"}</span>
                        </div>
                        <div className="space-y-0.5">
                          <span className="text-[8px] text-gray-400 uppercase tracking-widest block font-mono">Producer</span>
                          <span className="text-xs font-semibold text-white block truncate">{selectedSingleRelease.producer || "N/A"}</span>
                        </div>
                      </div>

                      <div className="h-[1px] w-full bg-white/5" />

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-0.5">
                          <span className="text-[8px] text-cyan-400 uppercase tracking-widest block font-mono font-bold">Track Language</span>
                          <span className="text-xs font-semibold text-white block truncate">{selectedSingleRelease.language || "Not specified"}</span>
                        </div>
                        <div className="space-y-0.5">
                          <span className="text-[8px] text-orange-400 uppercase tracking-widest block font-mono font-bold">Clip Start Time</span>
                          <span className="text-xs font-semibold text-white block truncate font-mono">{selectedSingleRelease.clip_start_time || "Not specified"}</span>
                        </div>
                      </div>

                      <div className="h-[1px] w-full bg-white/5" />

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-0.5">
                          <span className="text-[8px] text-gray-500 uppercase tracking-widest block font-mono">Licensing Type</span>
                          <span className="text-xs font-semibold text-purple-200 block uppercase font-mono">{selectedSingleRelease.license_type || "not specified"}</span>
                        </div>
                        <div className="space-y-0.5">
                          <span className="text-[8px] text-gray-500 uppercase tracking-widest block font-mono">Record Label</span>
                          <span className="text-xs font-semibold text-white block truncate">{selectedSingleRelease.label_name || "Independent"}</span>
                        </div>
                      </div>

                      <div className="h-[1px] w-full bg-white/5" />

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-0.5">
                          <span className="text-[8px] text-gray-500 uppercase tracking-widest block font-mono">Target Date</span>
                          <span className="text-xs font-semibold text-white block font-mono text-[11px]">{selectedSingleRelease.release_date || "Not Provided"}</span>
                        </div>
                        <div className="space-y-0.5">
                          <span className="text-[8px] text-gray-500 uppercase tracking-widest block font-mono">Explicit Lyrics</span>
                          <span className={`text-xs font-semibold block ${selectedSingleRelease.is_explicit ? "text-red-400 font-bold" : "text-gray-500"}`}>
                            {selectedSingleRelease.is_explicit ? "✓ Yes (Explicit)" : "✗ No (Clean)"}
                          </span>
                        </div>
                      </div>

                      <div className="h-[1px] w-full bg-white/5" />

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-0.5">
                          <span className="text-[8px] text-gray-500 uppercase tracking-widest block font-mono">Dolby Atmos Spatial Audio</span>
                          <span className={`text-xs font-semibold block ${selectedSingleRelease.is_dolby_atmos ? "text-cyan-400" : "text-gray-500"}`}>
                            {selectedSingleRelease.is_dolby_atmos ? "✓ True - Immersive Master" : "✗ False"}
                          </span>
                        </div>
                        <div className="space-y-0.5">
                          <span className="text-[8px] text-gray-500 uppercase tracking-widest block font-mono">Social Content ID (YouTube)</span>
                          <span className={`text-xs font-semibold block ${selectedSingleRelease.has_content_id ? "text-emerald-400 font-bold" : "text-gray-500"}`}>
                            {selectedSingleRelease.has_content_id ? "✓ True - Active Claims Enabled" : "✗ False"}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Artist & Profile Link Directories */}
                    <div className="bg-[#050507] rounded-2xl border border-white/5 p-4 space-y-3 font-sans">
                      <div className="flex items-center justify-between">
                        <span className="text-[9px] text-purple-400 font-bold uppercase tracking-widest block font-mono">
                          Artist & Streaming Profiles ({parseArtistProfiles(selectedSingleRelease).length})
                        </span>
                        <User className="h-3 w-3 text-purple-400" />
                      </div>

                      <div className="space-y-3">
                        {parseArtistProfiles(selectedSingleRelease).map((profile, index) => (
                          <div 
                            key={index}
                            className="p-3 bg-white/[0.02] border border-white/5 rounded-xl space-y-2.5 text-xs"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-white tracking-wide">{profile.name}</span>
                              <span className={`text-[8px] uppercase font-bold px-1.5 py-0.5 rounded ${
                                profile.type === 'Primary' 
                                  ? "bg-purple-500/10 text-purple-400 border border-purple-500/20"
                                  : "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                              }`}>
                                {profile.type}
                              </span>
                            </div>

                            <div className="grid grid-cols-1 gap-1.5 pt-1.5 border-t border-white/5">
                              {/* Instagram */}
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[9px] text-gray-500 uppercase font-mono">Instagram</span>
                                {profile.instagram ? (
                                  <a 
                                    href={`https://instagram.com/${profile.instagram.replace("@", "")}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-[10px] text-purple-400 hover:underline flex items-center gap-1 font-mono"
                                  >
                                    <Instagram className="h-2.5 w-2.5" />
                                    {profile.instagram}
                                  </a>
                                ) : (
                                  <span className="text-[10px] text-gray-600 font-mono italic">Not provided</span>
                                )}
                              </div>

                              {/* Spotify */}
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[9px] text-gray-500 uppercase font-mono font-bold">Spotify</span>
                                {profile.spotify && profile.spotify !== "No (Create New)" ? (
                                  <a 
                                    href={profile.spotify.startsWith("http") ? profile.spotify : `https://open.spotify.com/artist/${profile.spotify}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-[10px] text-emerald-400 hover:underline flex items-center gap-1 font-mono hover:text-emerald-300 font-semibold truncate max-w-[200px]"
                                    title={profile.spotify}
                                  >
                                    <ExternalLink className="h-2.5 w-2.5" />
                                    {profile.spotify.substring(0, 24)}...
                                  </a>
                                ) : profile.spotify === "No (Create New)" ? (
                                  <span className="text-[9px] text-purple-400 bg-purple-500/10 px-1 py-0.5 rounded font-mono font-bold uppercase tracking-wider">
                                    Create New Spotify Profile
                                  </span>
                                ) : (
                                  <span className="text-[10px] text-gray-650 font-mono italic">No Page (Create New)</span>
                                )}
                              </div>

                              {/* Apple Music */}
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[9px] text-gray-500 uppercase font-mono font-bold">Apple Music</span>
                                {profile.apple && profile.apple !== "No (Create New)" ? (
                                  <a 
                                    href={profile.apple.startsWith("http") ? profile.apple : `https://music.apple.com/artist/${profile.apple}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-[10px] text-pink-400 hover:underline flex items-center gap-1 font-mono hover:text-pink-300 font-semibold truncate max-w-[200px]"
                                    title={profile.apple}
                                  >
                                    <ExternalLink className="h-2.5 w-2.5" />
                                    {profile.apple.substring(0, 24)}...
                                  </a>
                                ) : profile.apple === "No (Create New)" ? (
                                  <span className="text-[9px] text-purple-400 bg-purple-500/10 px-1 py-0.5 rounded font-mono font-bold uppercase tracking-wider">
                                    Create New Apple Profile
                                  </span>
                                ) : (
                                  <span className="text-[10px] text-gray-650 font-mono italic">No Page (Create New)</span>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Artist Direct Contact Details */}
                    {(selectedSingleRelease.email || selectedSingleRelease.contact_number) && (
                      <div className="bg-purple-950/10 rounded-2xl border border-purple-500/10 p-4 space-y-3 font-sans">
                        <span className="text-[8px] text-purple-400 font-bold uppercase tracking-widest block font-mono">
                          Live Contact coordinates
                        </span>
                        
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                          {selectedSingleRelease.email && (
                            <div className="space-y-1">
                              <span className="text-[8px] text-gray-500 uppercase tracking-widest block font-mono">Primary Email</span>
                              <a 
                                href={`mailto:${selectedSingleRelease.email}`}
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-white hover:text-purple-300 transition-colors bg-white/5 px-2.5 py-1.5 rounded-xl border border-white/5 w-full justify-between"
                              >
                                <span className="truncate text-[11px] font-medium">{selectedSingleRelease.email}</span>
                                <Mail className="h-3.5 w-3.5 shrink-0 text-purple-400" />
                              </a>
                            </div>
                          )}

                          {selectedSingleRelease.contact_number && (
                            <div className="space-y-1">
                              <span className="text-[8px] text-gray-500 uppercase tracking-widest block font-mono">WhatsApp Call/Text</span>
                              <a 
                                href={`https://wa.me/${selectedSingleRelease.contact_number.replace(/\D/g, "")}`}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-white hover:text-purple-300 transition-colors bg-white/5 px-2.5 py-1.5 rounded-xl border border-white/5 w-full justify-between"
                              >
                                <span className="truncate text-[11px] font-medium">{selectedSingleRelease.contact_number}</span>
                                <Phone className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
                              </a>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Lyrics block */}
                    {selectedSingleRelease.lyrics && (
                      <div className="space-y-1 bg-[#050507] p-3.5 rounded-xl border border-white/5">
                        <span className="text-[8.5px] font-bold text-gray-500 uppercase tracking-wider block font-mono">Associated Lyrics</span>
                        <div className="text-xs text-gray-300 leading-relaxed font-normal whitespace-pre-wrap max-h-[140px] overflow-y-auto pr-1 select-text scrollbar-thin">
                          {selectedSingleRelease.lyrics}
                        </div>
                      </div>
                    )}

                    {/* Uploaded Distribution Assets (WAV and JPG) */}
                    <div className="space-y-3 bg-[#050507] p-4 rounded-xl border border-white/5">
                      <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest block font-mono">
                        Distribution Master Assets (WAV & JPG)
                      </span>
                      
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {/* Artwork jpg asset */}
                        <div className="bg-white/2 p-3 rounded-lg border border-white/5 flex flex-col justify-between space-y-2.5">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded bg-purple-500/10 text-purple-400 flex items-center justify-center shrink-0">
                              <Image className="h-4 w-4" />
                            </div>
                            <div className="min-w-0">
                              <span className="text-[9px] text-gray-400 uppercase tracking-wider block font-mono">Cover Artwork</span>
                              <span className="text-[11px] font-bold text-white block truncate">
                                {selectedSingleRelease.artwork_url ? "artwork.jpg" : "Missing Artwork"}
                              </span>
                            </div>
                          </div>
                          
                          {selectedSingleRelease.artwork_url && (
                            <div className="relative group cursor-pointer aspect-square rounded-md overflow-hidden border border-white/10">
                              <img 
                                src={selectedSingleRelease.artwork_url} 
                                alt="Distribution Cover Artwork"
                                className="w-full h-full object-cover group-hover:scale-105 transition-all duration-300"
                              />
                            </div>
                          )}

                          {selectedSingleRelease.artwork_url ? (
                            <a
                              href={selectedSingleRelease.artwork_url}
                              download={`${selectedSingleRelease.title.replace(/\s+/g, "_")}_Artwork.jpg`}
                              target="_blank"
                              rel="noreferrer"
                              className="w-full py-1.5 px-3 bg-purple-500 hover:bg-purple-600 text-white font-extrabold text-[9px] uppercase tracking-wider rounded-md text-center flex items-center justify-center gap-1.5 cursor-pointer select-none transition-colors"
                            >
                              <Download className="h-3 w-3" />
                              Download JPG
                            </a>
                          ) : (
                            <div className="text-[10px] text-gray-500 font-medium italic text-center py-1 bg-white/5 rounded">No asset file uploaded</div>
                          )}
                        </div>

                        {/* Audio wav asset */}
                        <div className="bg-white/2 p-3 rounded-lg border border-white/5 flex flex-col justify-between space-y-2.5">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded bg-cyan-500/10 text-cyan-400 flex items-center justify-center shrink-0">
                              <Music className="h-4 w-4" />
                            </div>
                            <div className="min-w-0">
                              <span className="text-[9px] text-gray-400 uppercase tracking-wider block font-mono">Audio Master</span>
                              <span className="text-[11px] font-bold text-white block truncate">
                                {selectedSingleRelease.audio_url ? "master_track.wav" : "Missing audio.wav"}
                              </span>
                            </div>
                          </div>

                          {selectedSingleRelease.audio_url && (
                            <div className="py-2">
                              <audio 
                                src={selectedSingleRelease.audio_url} 
                                controls 
                                className="w-full h-8 rounded bg-slate-900 border border-white/10"
                                style={{ colorScheme: "dark" }}
                              />
                            </div>
                          )}

                          {selectedSingleRelease.audio_url ? (
                            <a
                              href={selectedSingleRelease.audio_url}
                              download={`${selectedSingleRelease.title.replace(/\s+/g, "_")}_Master.wav`}
                              target="_blank"
                              rel="noreferrer"
                              className="w-full py-1.5 px-3 bg-cyan-500 hover:bg-cyan-650 text-white font-extrabold text-[9px] uppercase tracking-wider rounded-md text-center flex items-center justify-center gap-1.5 cursor-pointer select-none transition-colors"
                            >
                              <Download className="h-3 w-3" />
                              Download WAV
                            </a>
                          ) : (
                            <div className="text-[10px] text-gray-500 font-medium italic text-center py-1 bg-white/5 rounded">No audio files uploaded</div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Actions Workflows */}
                  <div className="space-y-3 pt-4 border-t border-white/5">
                    <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest font-mono block">Onboarding Workflow Actions</span>

                    <div className="grid grid-cols-2 gap-2 font-sans">
                      <button
                        onClick={() => updateSingleStatus(selectedSingleRelease.id, "Live & Transmitting")}
                        className={`py-2.5 px-3 rounded-xl font-extrabold text-[10px] uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                          selectedSingleRelease.status === "Live & Transmitting"
                            ? "bg-emerald-500 text-black shadow-[0_4px_15px_rgba(16,185,129,0.15)]"
                            : "bg-[#050507] hover:bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                        }`}
                      >
                        <Check className="h-3.5 w-3.5" />
                        Transmit Live
                      </button>
                      
                      <button
                        onClick={() => updateSingleStatus(selectedSingleRelease.id, "rejected")}
                        className={`py-2.5 px-3 rounded-xl font-extrabold text-[10px] uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                          selectedSingleRelease.status === "rejected"
                            ? "bg-red-500 text-white"
                            : "bg-[#050507] hover:bg-red-500/10 text-red-400 border border-red-500/20"
                        }`}
                      >
                        <X className="h-3.5 w-3.5" />
                        Flag / Decline
                      </button>
                    </div>

                    {selectedSingleRelease.status !== "pending" && (
                      <div className="pt-2 text-center">
                        <button
                          onClick={() => updateSingleStatus(selectedSingleRelease.id, "pending")}
                          className="px-2.5 py-1.5 bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition-all rounded-lg text-[9px] font-extrabold uppercase tracking-widest cursor-pointer border border-white/5"
                        >
                          Reset to Pending Review
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center p-8 text-gray-500">
                  <div className="w-12 h-12 bg-white/5 border border-white/5 text-gray-600 rounded-full flex items-center justify-center mb-3">
                    <Music className="h-6 w-6 text-gray-600 animate-pulse" />
                  </div>
                  <p className="text-sm font-bold text-white text-opacity-80">Select a Single Release</p>
                  <p className="text-xs max-w-[220px] mx-auto mt-1 leading-relaxed">
                    Identify release cards from the left catalog index to control status, audit license types, track Dolby Atmos encoding requests, and review lyric transcription registries.
                  </p>
                </div>
              )}
            </div>
          </>
        ) : activeTab === "plans" ? (
          <div className="lg:col-span-12 space-y-8" id="admin-plans-panel">
            {/* Action Feedback Banner */}
            {planActionMessage && (
              <div className="p-4 rounded-xl bg-purple-500/10 border border-purple-500/30 text-xs text-purple-300 flex items-center justify-between animate-fadeIn">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-purple-400" />
                  <span className="font-semibold">{planActionMessage}</span>
                </div>
                <button 
                  onClick={() => setPlanActionMessage(null)}
                  className="text-gray-400 hover:text-white p-1 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {/* SECTION 1: Dynamic Plans Catalog & Active/Inactive Toggles */}
            <div className="bg-[#0B0B0F]/90 border border-white/10 rounded-2xl p-6 sm:p-8 shadow-[0_15px_30px_rgba(0,0,0,0.4)] space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-white/5 pb-6 gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 font-mono text-[9px] font-black uppercase tracking-widest border border-purple-500/30">
                      Catalog Control
                    </span>
                    <span className="text-[10px] text-gray-500 font-mono">
                      {plansList.filter(p => p.isActive !== false).length} Active Live / {plansList.length} Total
                    </span>
                  </div>
                  <h3 className="text-base sm:text-lg font-extrabold text-white tracking-tight uppercase flex items-center gap-2 mt-1">
                    <Sliders className="h-5 w-5 text-purple-400" />
                    Distribution Plans & Feature Manager
                  </h3>
                  <p className="text-xs text-gray-400 mt-1 font-medium leading-relaxed max-w-3xl">
                    Add new distribution packages, tick/untick features, edit pricing, or toggle plans active/inactive with 1-click. Inactive plans are instantly hidden from public visitors and checkout.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleResetPlans}
                    className="px-3.5 py-2 bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white border border-white/10 rounded-xl text-[10px] font-extrabold uppercase tracking-widest transition-all cursor-pointer flex items-center gap-1.5"
                    title="Reset to default Wavora plans"
                  >
                    <RefreshCw className="h-3 w-3 text-gray-400" />
                    Reset Defaults
                  </button>
                  <button
                    type="button"
                    onClick={handleOpenNewPlan}
                    className="px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-xl text-[10px] font-extrabold uppercase tracking-widest transition-all shadow-[0_0_20px_rgba(168,85,247,0.3)] hover:shadow-[0_0_25px_rgba(168,85,247,0.5)] cursor-pointer flex items-center gap-1.5"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    + Add New Plan
                  </button>
                </div>
              </div>

              {/* Filter Pills */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-[10px] font-mono font-bold text-gray-500 uppercase mr-1">Filter:</span>
                {(
                  [
                    { id: "all", label: `All Plans (${plansList.length})` },
                    { id: "free", label: `Free Plan (${plansList.filter(p => p.planType === "free" || p.id === "free").length})` },
                    { id: "annual", label: `Annual (${plansList.filter(p => p.planType === "annual").length})` },
                    { id: "single", label: `Single Tracks (${plansList.filter(p => p.planType === "single").length})` },
                    { id: "active", label: `Active Live (${plansList.filter(p => p.isActive !== false).length})` },
                    { id: "inactive", label: `Inactive Hidden (${plansList.filter(p => p.isActive === false).length})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setPlanFilter(tab.id)}
                    className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                      planFilter === tab.id
                        ? "bg-purple-600 text-white shadow-sm"
                        : "bg-[#050507] text-gray-400 hover:text-white border border-white/5"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Plans Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {plansList
                  .filter(plan => {
                    if (planFilter === "free") return plan.planType === "free" || plan.id === "free";
                    if (planFilter === "annual") return plan.planType === "annual";
                    if (planFilter === "single") return plan.planType === "single";
                    if (planFilter === "active") return plan.isActive !== false;
                    if (planFilter === "inactive") return plan.isActive === false;
                    return true;
                  })
                  .map((plan, index) => {
                    const isPlanActive = plan.isActive !== false;
                    const priceDetails = getPlanPriceDetails(plan.id, plan.basePrice);
                    const isSingleType = plan.planType === "single";
                    const isFreeType = plan.planType === "free" || plan.id === "free";

                    return (
                      <div
                        key={plan.id}
                        className={`rounded-2xl border p-5 flex flex-col justify-between transition-all relative ${
                          isPlanActive
                            ? isFreeType
                              ? "bg-emerald-950/20 border-emerald-500/40 hover:border-emerald-500/60 shadow-[0_10px_25px_rgba(16,185,129,0.1)]"
                              : isSingleType
                              ? "bg-cyan-950/15 border-cyan-500/30 hover:border-cyan-500/50"
                              : "bg-[#111116] border-purple-500/25 hover:border-purple-500/45 shadow-[0_10px_25px_rgba(0,0,0,0.3)]"
                            : "bg-red-950/10 border-red-500/20 opacity-75 hover:opacity-100"
                        }`}
                      >
                        {/* Top Badges */}
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-3">
                            <div className="flex items-center gap-1.5">
                              <span className={`text-[9px] font-mono uppercase px-2 py-0.5 rounded font-black tracking-wider border ${
                                isFreeType
                                  ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                                  : isSingleType 
                                  ? "bg-cyan-500/10 text-cyan-400 border-cyan-500/20" 
                                  : "bg-purple-500/10 text-purple-400 border-purple-500/20"
                              }`}>
                                {isFreeType ? "100% Free Plan" : isSingleType ? "Single Track" : "Annual Plan"}
                              </span>
                              {plan.popular && (
                                <span className="text-[9px] font-mono uppercase px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 font-bold border border-amber-500/30">
                                  Most Popular
                                </span>
                              )}
                            </div>

                            {/* Live Active / Inactive Status Indicator */}
                            <span className={`text-[9px] font-mono font-bold uppercase px-2 py-0.5 rounded-full flex items-center gap-1.5 ${
                              isPlanActive
                                ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                                : "bg-red-500/15 text-red-400 border border-red-500/30"
                            }`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${isPlanActive ? "bg-emerald-400 animate-pulse" : "bg-red-400"}`} />
                              {isPlanActive ? "Active Live" : "Inactive / Hidden"}
                            </span>
                          </div>

                          {/* Plan Name & ID */}
                          <div className="flex items-start justify-between">
                            <div>
                              <h4 className="text-base font-extrabold text-white tracking-tight">{plan.name}</h4>
                              <p className="text-[10px] text-gray-500 font-mono mt-0.5">ID: {plan.id}</p>
                            </div>
                          </div>

                          {/* Price Tag Display */}
                          <div className="mt-3 p-3 rounded-xl bg-black/40 border border-white/5">
                            <div className="flex items-baseline gap-2">
                              {isFreeType ? (
                                <span className="text-lg font-black text-emerald-400 font-mono">
                                  ₹0 FREE
                                </span>
                              ) : priceDetails.hasOffer ? (
                                <>
                                  <span className="text-lg font-black text-white font-mono">
                                    ₹{priceDetails.finalPrice}
                                  </span>
                                  <span className="text-xs text-gray-500 line-through font-mono">
                                    ₹{priceDetails.basePrice}
                                  </span>
                                  <span className="text-[9px] font-bold text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded uppercase font-mono">
                                    {priceDetails.discountPercent}% OFF
                                  </span>
                                </>
                              ) : (
                                <span className="text-lg font-black text-white font-mono">
                                  ₹{plan.basePrice}
                                </span>
                              )}
                              <span className="text-[10px] text-gray-400 font-mono">
                                /{plan.period || (isFreeType ? "forever" : isSingleType ? "release" : "year")}
                              </span>
                            </div>
                            {plan.description && (
                              <p className="text-[11px] text-gray-400 mt-1 line-clamp-2 leading-relaxed">
                                {plan.description}
                              </p>
                            )}
                          </div>

                          {/* Features Summary List */}
                          <div className="mt-4 space-y-1.5">
                            <div className="flex items-center justify-between text-[10px] font-mono text-gray-400 uppercase font-bold">
                              <span>Included Features</span>
                              <span className="text-purple-400">{plan.features?.length || 0} features</span>
                            </div>
                            <div className="space-y-1 max-h-32 overflow-y-auto pr-1">
                              {(plan.features || []).slice(0, 4).map((f, i) => (
                                <div key={i} className="text-[10px] text-gray-300 flex items-start gap-1.5 leading-tight">
                                  <Check className="h-3 w-3 text-emerald-400 shrink-0 mt-0.5" />
                                  <span className="line-clamp-1">{f}</span>
                                </div>
                              ))}
                              {(plan.features?.length || 0) > 4 && (
                                <p className="text-[9px] text-gray-500 font-mono italic pl-4">
                                  + {(plan.features?.length || 0) - 4} more features...
                                </p>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Plan Card Action Controls */}
                        <div className="mt-5 pt-4 border-t border-white/10 space-y-2">
                          {/* Storefront Position / Ordering Control Row */}
                          <div className="p-2 rounded-xl bg-purple-950/20 border border-purple-500/20 flex items-center justify-between">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30">
                                Position #{index + 1}
                              </span>
                              <span className="text-[10px] text-gray-400 font-mono truncate">
                                Website Order
                              </span>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                disabled={index === 0}
                                onClick={() => handleMovePlanPosition(plan.id, "up")}
                                className={`px-2 py-1 rounded text-[10px] font-extrabold uppercase transition-all flex items-center gap-1 ${
                                  index === 0
                                    ? "text-gray-700 bg-white/5 cursor-not-allowed"
                                    : "text-purple-300 bg-purple-500/20 hover:bg-purple-500/30 hover:text-white cursor-pointer border border-purple-500/30"
                                }`}
                                title="Move Earlier in Storefront Position Order"
                              >
                                <ArrowUp className="h-3 w-3" />
                                Up
                              </button>
                              <button
                                type="button"
                                disabled={index === plansList.length - 1}
                                onClick={() => handleMovePlanPosition(plan.id, "down")}
                                className={`px-2 py-1 rounded text-[10px] font-extrabold uppercase transition-all flex items-center gap-1 ${
                                  index === plansList.length - 1
                                    ? "text-gray-700 bg-white/5 cursor-not-allowed"
                                    : "text-purple-300 bg-purple-500/20 hover:bg-purple-500/30 hover:text-white cursor-pointer border border-purple-500/30"
                                }`}
                                title="Move Later in Storefront Position Order"
                              >
                                <ArrowDown className="h-3 w-3" />
                                Down
                              </button>
                            </div>
                          </div>

                          {/* One-Click Activate / Inactivate Toggle Button */}
                          <button
                            type="button"
                            onClick={() => handleTogglePlanActive(plan.id)}
                            className={`w-full py-2 px-3 rounded-xl text-[10px] font-extrabold uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                              isPlanActive
                                ? "bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30"
                                : "bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40"
                            }`}
                          >
                            {isPlanActive ? (
                              <>
                                <EyeOff className="h-3.5 w-3.5" />
                                Deactivate (Hide from Users)
                              </>
                            ) : (
                              <>
                                <Eye className="h-3.5 w-3.5" />
                                Activate (Publish Live to Website)
                              </>
                            )}
                          </button>

                          {/* Edit & Delete Buttons */}
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => handleOpenEditPlan(plan)}
                              className="py-2 px-3 bg-white/5 hover:bg-white/10 text-white border border-white/10 rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1.5"
                            >
                              <Edit className="h-3 w-3 text-purple-400" />
                              Edit & Features
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeletePlan(plan.id, plan.name)}
                              className="py-2 px-3 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1.5"
                            >
                              <Trash2 className="h-3 w-3" />
                              Delete
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>
        ) : activeTab === "smart-links" ? (
          <div className="lg:col-span-12 space-y-6" id="admin-smart-links-panel">
            <div className="bg-[#0B0B0F] border border-white/10 rounded-2xl p-5 sm:p-6 shadow-[0_15px_30px_rgba(0,0,0,0.4)] space-y-5">
              {/* Header & Search */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-4">
                <div>
                  <h2 className="text-base font-extrabold text-white uppercase tracking-wider flex items-center gap-2">
                    <Link2 className="h-4.5 w-4.5 text-cyan-400" />
                    All Artist Smart Links ({smartLinks.length})
                  </h2>
                  <p className="text-xs text-gray-400 mt-1">
                    Admin-only directory of every smart link created across Wavora Live.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="relative flex-1 sm:flex-none sm:w-64">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-500" />
                    <input
                      type="text"
                      placeholder="Search title, artist, or slug..."
                      value={smartLinkSearch}
                      onChange={(e) => setSmartLinkSearch(e.target.value)}
                      className="w-full bg-[#050507] border border-white/10 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => loadSmartLinks()}
                    disabled={isLoadingSmartLinks}
                    className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-gray-200 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${isLoadingSmartLinks ? "animate-spin" : ""}`} />
                    Refresh
                  </button>
                  <button
                    type="button"
                    onClick={() => window.dispatchEvent(new CustomEvent("open-smartlink"))}
                    className="px-3.5 py-2 rounded-xl bg-gradient-purple-cyan text-white text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer hover:opacity-95"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Create New
                  </button>
                </div>
              </div>

              {/* Cards Grid */}
              {(() => {
                const q = smartLinkSearch.trim().toLowerCase();
                const filtered = smartLinks.filter(
                  (item) =>
                    !q ||
                    item.title.toLowerCase().includes(q) ||
                    item.artist.toLowerCase().includes(q) ||
                    item.id.toLowerCase().includes(q)
                );

                if (filtered.length === 0) {
                  return (
                    <div className="p-12 text-center border border-dashed border-white/10 rounded-xl">
                      <Link2 className="h-8 w-8 text-gray-600 mx-auto mb-3" />
                      <p className="text-sm font-bold text-gray-300">
                        {smartLinks.length === 0 ? "No smart links created yet" : "No smart links match your search"}
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        Smart links created by artists at wavora.live/smartlink will appear here for admins.
                      </p>
                    </div>
                  );
                }

                return (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filtered.map((item) => {
                      const platformCount = [
                        item.spotifyUrl,
                        item.appleMusicUrl,
                        item.jioSaavnUrl,
                        item.youtubeUrl,
                        ...(item.extraLinks || []).map((e) => e.url),
                      ].filter((u) => Boolean(sanitizeExternalUrl(u))).length;

                      return (
                        <div
                          key={item.id}
                          className="bg-[#12121b] border border-white/10 rounded-xl p-4 flex flex-col justify-between hover:border-cyan-500/30 transition-all"
                        >
                          <div className="space-y-3">
                            <div className="flex items-center gap-3">
                              <img
                                src={sanitizeArtworkUrl(item.artworkUrl) || PRESET_ARTWORKS[0]}
                                alt={item.title}
                                className="w-14 h-14 rounded-lg object-cover border border-white/10 shrink-0"
                                referrerPolicy="no-referrer"
                              />
                              <div className="min-w-0 flex-1">
                                <h3 className="text-sm font-bold text-white truncate">{item.title}</h3>
                                <p className="text-xs font-semibold text-purple-300 truncate">{item.artist}</p>
                                <p className="text-[11px] text-gray-500 mt-0.5">
                                  {platformCount} platform{platformCount === 1 ? "" : "s"} • {item.visits} clicks
                                </p>
                              </div>
                            </div>

                            <div className="px-2.5 py-1.5 bg-black/40 border border-white/5 rounded-lg text-[11px] font-mono text-gray-300 truncate select-all">
                              wavora.live/s/{item.id}
                            </div>

                            <div className="flex items-center justify-between text-[10px] text-gray-500 font-mono">
                              <span>
                                Created {new Date(item.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 pt-3 mt-3 border-t border-white/10">
                            {smartLinkConfirmDeleteId === item.id ? (
                              <>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    setSmartLinkConfirmDeleteId(null);
                                    await deleteSmartLinkFromSupabase(item.id);
                                    await loadSmartLinks();
                                  }}
                                  className="flex-1 py-2 rounded-lg bg-red-500 hover:bg-red-600 text-white text-[11px] font-bold cursor-pointer"
                                >
                                  Confirm Delete
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setSmartLinkConfirmDeleteId(null)}
                                  className="py-2 px-3 rounded-lg bg-white/10 hover:bg-white/15 text-gray-200 text-[11px] font-bold cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() =>
                                    window.dispatchEvent(
                                      new CustomEvent("open-smartlink-view", { detail: { slug: item.id } })
                                    )
                                  }
                                  className="flex-1 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-bold text-white flex items-center justify-center gap-1.5 cursor-pointer"
                                >
                                  <ExternalLink className="h-3.5 w-3.5 text-cyan-400" />
                                  Open
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    navigator.clipboard.writeText(getPublicSmartLinkUrl(item.id)).catch(() => {});
                                    setSmartLinkCopiedId(item.id);
                                    setTimeout(() => setSmartLinkCopiedId(null), 2000);
                                  }}
                                  className="flex-1 py-2 rounded-lg bg-white hover:bg-gray-100 text-[11px] font-extrabold text-black flex items-center justify-center gap-1.5 cursor-pointer"
                                >
                                  {smartLinkCopiedId === item.id ? (
                                    <>
                                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                                      Copied
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="h-3.5 w-3.5" />
                                      Copy
                                    </>
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setSmartLinkConfirmDeleteId(item.id)}
                                  className="p-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 cursor-pointer"
                                  title="Delete smart link"
                                  aria-label="Delete smart link"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </div>
          </div>
        ) : null}
      </div>

      {/* PLAN CREATION & FEATURE-TICKING MODAL */}
      {planModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-[#0B0B0F] border border-white/15 rounded-2xl w-full max-w-2xl max-h-[90dvh] flex flex-col shadow-[0_25px_60px_rgba(0,0,0,0.8)] overflow-hidden animate-scaleUp">
            {/* Modal Header */}
            <div className="shrink-0 px-4 sm:px-6 py-3.5 sm:py-4 border-b border-white/10 flex items-center justify-between gap-3 bg-[#0B0B0F]">
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-extrabold text-white uppercase tracking-tight flex items-center gap-2 truncate">
                  <Sliders className="h-4 w-4 text-purple-400 shrink-0" />
                  <span className="truncate">{isCreatingPlan ? "Add New Distribution Plan" : `Edit Plan: ${editingPlan?.name}`}</span>
                </h3>
                <p className="text-[11px] sm:text-xs text-gray-400 mt-0.5 hidden sm:block">
                  Configure plan pricing, plan model (Free/Annual/Single), and customize feature checklist.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPlanModalOpen(false)}
                className="h-9 w-9 shrink-0 flex items-center justify-center text-white bg-white/10 hover:bg-white/20 border border-white/15 rounded-full cursor-pointer active:scale-95"
                aria-label="Close Plan Modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-4 sm:p-6 space-y-5 sm:space-y-6 overflow-y-auto overscroll-contain flex-1 min-h-0 text-xs">
              {/* Row 1: Plan Name & Plan Type */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider font-mono">
                    Plan Name *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Pro Platinum Artist"
                    value={planForm.name || ""}
                    onChange={(e) => setPlanForm(prev => ({ ...prev, name: e.target.value }))}
                    className="w-full bg-[#050507] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-purple-500 font-medium"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider font-mono">
                    Plan Model / Type
                  </label>
                  <select
                    value={planForm.planType || "annual"}
                    onChange={(e) => {
                      const newType = e.target.value as "annual" | "single" | "free";
                      setPlanForm(prev => ({
                        ...prev,
                        planType: newType,
                        period: newType === "free" ? "forever" : newType === "single" ? "one-time release" : "year",
                        ctaText: newType === "free" ? "Apply for Free" : newType === "single" ? "Launch Single Track" : "Apply for Distribution",
                        basePrice: newType === "free" ? 0 : (prev.basePrice || 999),
                        offerPrice: newType === "free" ? 0 : prev.offerPrice
                      }));
                    }}
                    className="w-full bg-[#050507] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-purple-500 font-medium"
                  >
                    <option value="annual">Annual Subscription (Recurring)</option>
                    <option value="single">Single Track Release (One-Time)</option>
                    <option value="free">Free Distribution (100% Free)</option>
                  </select>
                </div>
              </div>

              {/* Row 2: Base Price, Offer Price, Period */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider font-mono">
                    Base Price (₹) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="e.g. 999"
                    value={planForm.basePrice ?? ""}
                    onChange={(e) => setPlanForm(prev => ({ ...prev, basePrice: e.target.value === "" ? 0 : Number(e.target.value) }))}
                    className="w-full bg-[#050507] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white font-mono placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-purple-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider font-mono">
                    Offer Price (₹) (Optional)
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="e.g. 499 (or leave blank)"
                    value={planForm.offerPrice !== null && planForm.offerPrice !== undefined ? planForm.offerPrice : ""}
                    onChange={(e) => setPlanForm(prev => ({ ...prev, offerPrice: e.target.value === "" ? null : Number(e.target.value) }))}
                    className="w-full bg-[#050507] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white font-mono placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-purple-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider font-mono">
                    Billing Period Text
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. year, release, forever"
                    value={planForm.period || ""}
                    onChange={(e) => setPlanForm(prev => ({ ...prev, period: e.target.value }))}
                    className="w-full bg-[#050507] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-purple-500"
                  />
                </div>
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider font-mono">
                  Plan Description
                </label>
                <textarea
                  rows={2}
                  placeholder="Short summary of this plan..."
                  value={planForm.description || ""}
                  onChange={(e) => setPlanForm(prev => ({ ...prev, description: e.target.value }))}
                  className="w-full bg-[#050507] border border-white/10 rounded-xl p-3 text-xs text-white placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-purple-500 leading-relaxed"
                />
              </div>

              {/* Active & Popular Checkboxes */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-3.5 rounded-xl bg-black/40 border border-white/5">
                <label className="flex items-center gap-3 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={planForm.isActive !== false}
                    onChange={(e) => setPlanForm(prev => ({ ...prev, isActive: e.target.checked }))}
                    className="h-4 w-4 rounded border-white/20 bg-[#050507] text-purple-600 focus:ring-purple-500"
                  />
                  <div>
                    <span className="text-xs font-bold text-white block">Active on Website</span>
                    <span className="text-[10px] text-gray-500">Uncheck to hide this plan from visitors</span>
                  </div>
                </label>

                <label className="flex items-center gap-3 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={Boolean(planForm.popular)}
                    onChange={(e) => setPlanForm(prev => ({ ...prev, popular: e.target.checked }))}
                    className="h-4 w-4 rounded border-white/20 bg-[#050507] text-purple-600 focus:ring-purple-500"
                  />
                  <div>
                    <span className="text-xs font-bold text-white block">"Most Popular" Badge</span>
                    <span className="text-[10px] text-gray-500">Highlight this plan with a glow badge</span>
                  </div>
                </label>
              </div>

              {/* FEATURE SEQUENCE ORDER RE-ORDERING SECTION */}
              {planForm.features && planForm.features.length > 0 && (
                <div className="space-y-2 p-3.5 rounded-xl bg-purple-950/25 border border-purple-500/30">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[11px] font-black text-purple-300 uppercase tracking-wider font-mono flex items-center gap-1.5">
                        <ArrowUpDown className="h-4 w-4 text-purple-400" />
                        Feature Display Sequence / Order ({planForm.features.length} Items)
                      </span>
                      <p className="text-[10px] text-gray-400">
                        Use <span className="text-purple-300 font-bold">▲ Up</span> and <span className="text-purple-300 font-bold">▼ Down</span> arrows to re-order the exact checklist sequence displayed on the website card.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                    {planForm.features.map((feat, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between p-2 rounded-lg bg-[#050507] border border-white/10 hover:border-purple-500/40 transition-colors"
                      >
                        <div className="flex items-center gap-2 min-w-0 pr-2">
                          <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30 shrink-0">
                            #{idx + 1}
                          </span>
                          <span className="text-xs text-white font-medium truncate">
                            {feat}
                          </span>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={(e) => handleMoveFeatureInSequence(idx, "up", e)}
                            className={`p-1 rounded transition-colors ${
                              idx === 0
                                ? "text-gray-700 cursor-not-allowed"
                                : "text-purple-300 hover:text-white hover:bg-purple-500/20 cursor-pointer"
                            }`}
                            title="Move Up in Sequence"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === (planForm.features?.length || 0) - 1}
                            onClick={(e) => handleMoveFeatureInSequence(idx, "down", e)}
                            className={`p-1 rounded transition-colors ${
                              idx === (planForm.features?.length || 0) - 1
                                ? "text-gray-700 cursor-not-allowed"
                                : "text-purple-300 hover:text-white hover:bg-purple-500/20 cursor-pointer"
                            }`}
                            title="Move Down in Sequence"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleFeatureInPlan(feat)}
                            className="p-1 text-gray-500 hover:text-red-400 rounded transition-colors ml-1 cursor-pointer"
                            title="Remove from plan"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* DYNAMIC FEATURE CHECKLIST BUILDER */}
              <div className="space-y-3 pt-2 border-t border-white/10">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <label className="text-[11px] font-extrabold text-white uppercase tracking-wider font-mono flex items-center gap-1.5">
                      <CheckSquare className="h-4 w-4 text-purple-400" />
                      Master Features Catalog Checklist ({planForm.features?.length || 0} Enabled)
                    </label>
                    <p className="text-[10px] text-gray-400">
                      Tick/untick features to include them in this plan, or add custom deliverables below.
                    </p>
                  </div>

                  {/* Feature Search Box */}
                  <input
                    type="text"
                    placeholder="Search features..."
                    value={planSearchFeature}
                    onChange={(e) => setPlanSearchFeature(e.target.value)}
                    className="bg-[#050507] border border-white/10 rounded-lg px-2.5 py-1 text-[11px] text-white placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-purple-500 w-full sm:w-48"
                  />
                </div>

                {/* Checklist Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto p-3 rounded-xl bg-black/40 border border-white/5">
                  {availableFeatures
                    .filter(feat => !planSearchFeature || feat.toLowerCase().includes(planSearchFeature.toLowerCase()))
                    .map((feature, idx) => {
                      const isChecked = (planForm.features || []).includes(feature);
                      return (
                        <div
                          key={idx}
                          onClick={() => handleToggleFeatureInPlan(feature)}
                          className={`p-2.5 rounded-lg border flex items-start justify-between gap-2 cursor-pointer transition-all ${
                            isChecked
                              ? "bg-purple-950/20 border-purple-500/40 text-white"
                              : "bg-[#050507] border-white/5 text-gray-400 hover:text-gray-200 hover:border-white/15"
                          }`}
                        >
                          <div className="flex items-start gap-2.5">
                            <div className="mt-0.5 shrink-0">
                              {isChecked ? (
                                <CheckSquare className="h-3.5 w-3.5 text-purple-400" />
                              ) : (
                                <Square className="h-3.5 w-3.5 text-gray-600" />
                              )}
                            </div>
                            <span className="text-[11px] leading-tight select-none">
                              {feature}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={(e) => handleRemoveChecklistItem(feature, e)}
                            className="p-1 text-gray-600 hover:text-red-400 rounded transition-colors shrink-0"
                            title="Remove from master checklist"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      );
                    })}
                </div>

                {/* Add Custom Feature to Checklist Row */}
                <div className="p-3 rounded-xl bg-purple-950/20 border border-purple-500/20 space-y-2">
                  <span className="text-[10px] font-bold text-purple-300 uppercase tracking-widest font-mono block">
                    + Add New Custom Feature to Checklist
                  </span>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="e.g. Free Dolby Atmos Mastering Check..."
                      value={customFeatureText}
                      onChange={(e) => setCustomFeatureText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddNewChecklistItem();
                        }
                      }}
                      className="flex-1 bg-[#050507] border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-purple-500"
                    />
                    <button
                      type="button"
                      onClick={handleAddNewChecklistItem}
                      className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 shadow-lg"
                    >
                      + Add to Checklist
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 border-t border-white/10 flex items-center justify-end gap-3 bg-black/40">
              <button
                type="button"
                onClick={() => setPlanModalOpen(false)}
                className="px-4 py-2 bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white rounded-xl text-xs font-bold transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSavePlanForm}
                className="px-5 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-xl text-xs font-extrabold uppercase tracking-wider transition-all shadow-[0_0_20px_rgba(168,85,247,0.3)] cursor-pointer"
              >
                {isCreatingPlan ? "Create & Publish Plan" : "Save Plan Changes"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="py-5 px-6 border-t border-white/5 text-center text-[10px] text-gray-500 font-mono flex flex-col sm:flex-row items-center justify-between gap-4 z-10 bg-[#070709]">
        <span>© {new Date().getFullYear()} Wavora Live. Distribution Registry. Internal authorized use solely.</span>
        <div className="flex gap-4">
          <button onClick={onBackToMain} className="hover:text-white transition-colors cursor-pointer uppercase tracking-wider text-[9px] font-bold">
            Back to Public Homepage
          </button>
        </div>
      </footer>
    </div>
  );
}
