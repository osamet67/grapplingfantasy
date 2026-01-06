import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { verify } from "https://deno.land/x/djwt@v2.8/mod.ts";

const ALLOWED_ORIGIN = Deno.env.get('VITE_APP_URL') || 'https://grapplingleague.info';
const JWT_SECRET = Deno.env.get('ADMIN_JWT_SECRET');

const getCorsHeaders = (origin: string | null) => {
  const allowedOrigins = [
    ALLOWED_ORIGIN,
    'http://localhost:5173',
    'http://localhost:3000',
  ];

  const corsOrigin = origin && allowedOrigins.includes(origin) ? origin : ALLOWED_ORIGIN;

  return {
    'Access-Control-Allow-Origin': corsOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, cookie',
    'Access-Control-Allow-Credentials': 'true',
  };
};

serve(async (req) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    if (!JWT_SECRET) {
      console.error('JWT secret not configured');
      return new Response(
        JSON.stringify({ valid: false, error: 'Server configuration error' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Extract JWT from cookie
    const cookies = req.headers.get('cookie');
    if (!cookies) {
      return new Response(
        JSON.stringify({ valid: false, error: 'No session cookie' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const adminSessionMatch = cookies.match(/admin_session=([^;]+)/);
    if (!adminSessionMatch) {
      return new Response(
        JSON.stringify({ valid: false, error: 'No admin session' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const jwt = adminSessionMatch[1];

    // Verify JWT
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(JWT_SECRET),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign", "verify"]
    );

    try {
      const payload = await verify(jwt, key);

      if (payload.role !== 'admin') {
        return new Response(
          JSON.stringify({ valid: false, error: 'Invalid role' }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      return new Response(
        JSON.stringify({ valid: true, username: payload.sub }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    } catch (error) {
      console.log('JWT verification failed:', error);
      return new Response(
        JSON.stringify({ valid: false, error: 'Invalid or expired session' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
  } catch (error) {
    console.error('Error in verify-admin function:', error);
    return new Response(
      JSON.stringify({ valid: false, error: 'Verification error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
