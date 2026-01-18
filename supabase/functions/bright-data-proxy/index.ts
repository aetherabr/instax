import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
};

const BRIGHT_DATA_BASE_URL = 'https://api.brightdata.com/datasets/v3';

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { action, snapshot_id, username, dataset_id } = await req.json();

    const { data: provider, error: providerError } = await supabase
      .from('api_providers')
      .select('*')
      .eq('category', 'PROFILE')
      .eq('is_active', true)
      .not('api_key', 'is', null)
      .order('priority', { ascending: true })
      .limit(1)
      .single();

    if (providerError || !provider || !provider.api_key) {
      return new Response(
        JSON.stringify({ error: 'No active PROFILE provider with API key found' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const apiKey = provider.api_key;
    const datasetId = dataset_id || 'gd_l1vikfch901nx3by4';

    let response: Response;

    switch (action) {
      case 'trigger': {
        const triggerUrl = `${BRIGHT_DATA_BASE_URL}/trigger?dataset_id=${datasetId}&include_errors=true&type=discover_new&discover_by=user_name`;
        response = await fetch(triggerUrl, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify([{ user_name: username }])
        });
        break;
      }

      case 'progress': {
        if (!snapshot_id) {
          return new Response(
            JSON.stringify({ error: 'snapshot_id is required for progress check' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
        const progressUrl = `${BRIGHT_DATA_BASE_URL}/progress/${snapshot_id}`;
        response = await fetch(progressUrl, {
          method: 'GET',
          headers: { 'Authorization': `Bearer ${apiKey}` }
        });
        break;
      }

      case 'fetch': {
        if (!snapshot_id) {
          return new Response(
            JSON.stringify({ error: 'snapshot_id is required for fetching results' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
        const fetchUrl = `${BRIGHT_DATA_BASE_URL}/snapshot/${snapshot_id}?format=json`;
        response = await fetch(fetchUrl, {
          method: 'GET',
          headers: { 'Authorization': `Bearer ${apiKey}` }
        });
        break;
      }

      default:
        return new Response(
          JSON.stringify({ error: 'Invalid action. Use: trigger, progress, or fetch' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
    }

    const responseText = await response.text();
    let responseData;
    try {
      responseData = JSON.parse(responseText);
    } catch {
      responseData = { raw: responseText };
    }

    if (!response.ok) {
      return new Response(
        JSON.stringify({ error: `Bright Data API error: ${response.status}`, details: responseData }),
        { status: response.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify(responseData),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
