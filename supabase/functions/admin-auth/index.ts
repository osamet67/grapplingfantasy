import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { create, verify, getNumericDate } from "https://deno.land/x/djwt@v2.8/mod.ts";

// Get allowed origin from environment or default to production URL
const ALLOWED_ORIGIN = Deno.env.get('VITE_APP_URL') || 'https://grapplingleague.info';
const JWT_SECRET = Deno.env.get('ADMIN_JWT_SECRET');

// SECURITY: Restricted CORS - only allow requests from your app domain
const getCorsHeaders = (origin: string | null) => {
  const allowedOrigins = [
    ALLOWED_ORIGIN,
    'http://localhost:5173', // Development
    'http://localhost:3000', // Alternative dev port
  ];

  const corsOrigin = origin && allowedOrigins.includes(origin) ? origin : ALLOWED_ORIGIN;

  return {
    'Access-Control-Allow-Origin': corsOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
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
    const { username, password } = await req.json();

    const adminUsername = Deno.env.get('ADMIN_USERNAME');
    const adminPassword = Deno.env.get('ADMIN_PASSWORD');

    if (!adminUsername || !adminPassword) {
      console.error('Admin credentials not configured');
      return new Response(
        JSON.stringify({ success: false, error: 'Admin credentials not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!JWT_SECRET) {
      console.error('JWT secret not configured');
      return new Response(
        JSON.stringify({ success: false, error: 'Server configuration error' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate credentials
    const isValid = username === adminUsername && password === adminPassword;

    if (!isValid) {
      console.log(`Admin login attempt failed for username: ${username}`);
      return new Response(
        JSON.stringify({ success: false, error: 'Invalid credentials' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Admin login successful: ${username}`);

    // Generate JWT token
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(JWT_SECRET),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign", "verify"]
    );

    const jwt = await create(
      { alg: "HS256", typ: "JWT" },
      {
        sub: username,
        role: "admin",
        exp: getNumericDate(60 * 60), // 1 hour expiry
        iat: getNumericDate(0),
      },
      key
    );

    // Set HTTP-only cookie for security
    const cookieHeader = `admin_session=${jwt}; HttpOnly; Secure; SameSite=Strict; Max-Age=3600; Path=/`;

    return new Response(
      JSON.stringify({ success: true }),
      {
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
          'Set-Cookie': cookieHeader,
        }
      }
    );
  } catch (error) {
    console.error('Error in admin-auth function:', error);
    return new Response(
      JSON.stringify({ success: false, error: 'Authentication error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
