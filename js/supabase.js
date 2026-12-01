import { createClient } from
  "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://qexpmiabihuericnrvvy.supabase.co";

const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_7WKRPotgiUh1qYT72K63Sw_vooVktA8";

export const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);