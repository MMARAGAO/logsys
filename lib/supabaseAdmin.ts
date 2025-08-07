import { createClient } from "@supabase/supabase-js";

export const supabaseAdmin = createClient(
  "https://csqwgplaoxrtjudzwhmv.supabase.co", // Supabase URL
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNzcXdncGxhb3hydGp1ZHp3aG12Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1MzM1Nzc1NiwiZXhwIjoyMDY4OTMzNzU2fQ.SKi8Ai5IyV0V0lGCOVn_iIJfEqWTtwhpjR5G_SkVLdw" // Chave secreta do service_role
);
