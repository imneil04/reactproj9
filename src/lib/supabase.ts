import { createClient } from "@supabase/supabase-js";

export const supabase = createClient(
  //keep it server-side without NEXT_PUBLIC prefix
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_ANON_KEY!,
  { auth: { persistSession: false } }
);