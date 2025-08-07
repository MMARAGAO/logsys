// supabase.ts
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = "https://csqwgplaoxrtjudzwhmv.supabase.co";
const supabaseAnonKey =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNzcXdncGxhb3hydGp1ZHp3aG12Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTMzNTc3NTYsImV4cCI6MjA2ODkzMzc1Nn0.Rcl9-9ct3_o8r-DFyatFEiqUjKCEv_KFnSaZdkEoY0w";

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
