import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.8";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

serve(async (req) => {
  // Handle CORS preflight request
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // 1. Get environment variables
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // 2. Validate JWT and get user session
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Missing authorization token." }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Invalid auth token session." }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 3. Verify Admin role in database
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profileError || !profile || profile.role !== "admin") {
      return new Response(JSON.stringify({ error: "Access denied. Admin role required." }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 4. Parse & Validate request parameters
    const { action, payload } = await req.json();

    if (!action || !payload) {
      return new Response(JSON.stringify({ error: "Missing action or payload parameter." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 5. Execute secure database operation based on action
    let resultData = null;

    if (action === "ADD_ITEM") {
      const { name, price, category, description, colors, image_url } = payload;
      if (!name || isNaN(Number(price)) || Number(price) <= 0 || !image_url) {
        throw new Error("Invalid product fields. Ensure price is positive and image exists.");
      }

      const { data, error } = await supabase
        .from("furniture_items")
        .insert([{ name, price: Number(price), category, description, colors, image_url }])
        .select()
        .single();

      if (error) throw error;
      resultData = data;

      // Log activity in transaction
      await supabase.from("activity_logs").insert([
        {
          admin_id: user.id,
          action: "ADD_ITEM",
          details: { item_id: data.id, item_name: data.name, admin_email: user.email },
        },
      ]);
    } 
    
    else if (action === "EDIT_ITEM") {
      const { id, name, price, category, description, colors, image_url } = payload;
      if (!id || !name || isNaN(Number(price)) || Number(price) <= 0) {
        throw new Error("Invalid parameters for edit operation.");
      }

      const { data, error } = await supabase
        .from("furniture_items")
        .update({ name, price: Number(price), category, description, colors, image_url })
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      resultData = data;

      // Log activity
      await supabase.from("activity_logs").insert([
        {
          admin_id: user.id,
          action: "EDIT_ITEM",
          details: { item_id: data.id, item_name: data.name, admin_email: user.email },
        },
      ]);
    } 
    
    else if (action === "TOGGLE_HIDE") {
      const { id, is_hidden } = payload;
      if (!id) throw new Error("Missing item id.");

      const { data, error } = await supabase
        .from("furniture_items")
        .update({ is_hidden: !!is_hidden })
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      resultData = data;

      // Log activity
      await supabase.from("activity_logs").insert([
        {
          admin_id: user.id,
          action: is_hidden ? "HIDE_ITEM" : "UNHIDE_ITEM",
          details: { item_id: data.id, item_name: data.name, admin_email: user.email },
        },
      ]);
    } 
    
    else {
      return new Response(JSON.stringify({ error: `Unsupported action: ${action}` }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ success: true, data: resultData }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (err) {
    return new Response(JSON.stringify({ error: err.message || "Internal server error." }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
