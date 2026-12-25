import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "https://esm.sh/resend@6.51.2";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

// SECURITY: HTML escape function to prevent XSS in emails
function escapeHtml(text: string): string {
  const map: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;',
  };
  return text.replace(/[&<>"']/g, (m) => map[m]);
}

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface NotificationRequest {
  type: "comment" | "draft_started" | "results_posted" | "trade_proposed" | "free_agency" | "draft_nomination" | "draft_bid";
  league_id: string;
  exclude_user_id?: string; // Optional: Don't notify the user who triggered the event (used for comments only)
  include_all?: boolean; // If true, include all members regardless of exclude_user_id
  data?: Record<string, any>;
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { type, league_id, exclude_user_id, include_all, data }: NotificationRequest = await req.json();

    console.log(`Processing notification: type=${type}, league_id=${league_id}`);

    // Get league info
    const { data: league, error: leagueError } = await supabase
      .from("leagues")
      .select("name")
      .eq("id", league_id)
      .single();

    if (leagueError || !league) {
      console.error("League not found:", leagueError);
      return new Response(JSON.stringify({ error: "League not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Get all league members with their profile emails
    const { data: members, error: membersError } = await supabase
      .from("league_members")
      .select("user_id, team_name, profiles(email, name)")
      .eq("league_id", league_id);

    if (membersError) {
      console.error("Error fetching members:", membersError);
      throw membersError;
    }

    // Filter out the user who triggered the event (unless include_all is true)
    const recipients = members
      ?.filter((m: any) => {
        if (!m.profiles?.email) return false;
        if (include_all) return true;
        return m.user_id !== exclude_user_id;
      })
      .map((m: any) => ({
        email: m.profiles.email,
        name: m.profiles.name || m.team_name,
      })) || [];

    if (recipients.length === 0) {
      console.log("No recipients to notify");
      return new Response(JSON.stringify({ message: "No recipients" }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Build email content based on notification type
    let subject = "";
    let htmlContent = "";
    const leagueName = league.name;

    switch (type) {
      case "comment":
        // SECURITY: Escape HTML to prevent XSS in email
        const posterName = escapeHtml(data?.poster_name || "Someone");
        const commentContent = escapeHtml(data?.content || "");
        const escapedLeagueName = escapeHtml(leagueName);

        subject = `New comment in ${escapedLeagueName}`;
        htmlContent = `
          <h2>New Comment in ${escapedLeagueName}</h2>
          <p><strong>${posterName}</strong> posted a comment:</p>
          <blockquote style="background: #f5f5f5; padding: 12px; border-left: 4px solid #d4af37; margin: 16px 0;">
            ${commentContent}
          </blockquote>
          <p><a href="${Deno.env.get("VITE_APP_URL") || "https://grapplingleague.info"}/league/${league_id}">View in League</a></p>
        `;
        break;

      case "draft_started":
        subject = `Draft starting now in ${leagueName}!`;
        htmlContent = `
          <h2>🎯 Draft Starting!</h2>
          <p>The draft for <strong>${leagueName}</strong> is starting now.</p>
          <p>Join the draft room to build your roster!</p>
          <p><a href="${Deno.env.get("VITE_APP_URL") || "https://grapplingleague.info"}/draft/${league_id}" style="display: inline-block; background: #d4af37; color: #000; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold;">Join Draft Room</a></p>
        `;
        break;

      case "results_posted":
        subject = `New results posted in ${leagueName}`;
        htmlContent = `
          <h2>📊 Results Posted</h2>
          <p>New match results have been scored for <strong>${leagueName}</strong>.</p>
          <p>Check the standings to see how your roster performed!</p>
          <p><a href="${Deno.env.get("VITE_APP_URL") || "https://grapplingleague.info"}/league/${league_id}/standings" style="display: inline-block; background: #d4af37; color: #000; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold;">View Standings</a></p>
        `;
        break;

      case "trade_proposed":
        subject = `New trade proposal in ${leagueName}`;
        htmlContent = `
          <h2>🔄 Trade Proposed</h2>
          <p>A new trade has been proposed in <strong>${leagueName}</strong>.</p>
          <p>Check it out and cast your vote!</p>
          <p><a href="${Deno.env.get("VITE_APP_URL") || "https://grapplingleague.info"}/league/${league_id}/trades" style="display: inline-block; background: #d4af37; color: #000; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold;">View Trades</a></p>
        `;
        break;

      case "free_agency":
        subject = `Free agency activity in ${leagueName}`;
        htmlContent = `
          <h2>📢 Free Agency Update</h2>
          <p>There's new free agency activity in <strong>${leagueName}</strong>.</p>
          <p><a href="${Deno.env.get("VITE_APP_URL") || "https://grapplingleague.info"}/league/${league_id}/free-agency" style="display: inline-block; background: #d4af37; color: #000; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold;">View Free Agency</a></p>
        `;
        break;

      case "draft_nomination":
        // SECURITY: Escape all user-provided data
        const athleteName = escapeHtml(data?.athlete_name || "An athlete");
        const nominatorName = escapeHtml(data?.nominator_name || "Someone");

        subject = `🎯 ${athleteName} nominated in ${escapeHtml(leagueName)}`;
        htmlContent = `
          <h2>🎯 New Nomination!</h2>
          <p><strong>${nominatorName}</strong> has nominated <strong>${athleteName}</strong> in the draft.</p>
          <p>Starting bid: <strong>${parseInt(data?.starting_bid) || 1} FC</strong></p>
          <p>Get to the draft room to place your bid!</p>
          <p><a href="${Deno.env.get("VITE_APP_URL") || "https://grapplingleague.info"}/draft/${league_id}" style="display: inline-block; background: #d4af37; color: #000; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold;">Join Draft Room</a></p>
        `;
        break;

      case "draft_bid":
        // SECURITY: Escape all user-provided data
        const bidAthleteNameEscaped = escapeHtml(data?.athlete_name || "an athlete");
        const bidderName = escapeHtml(data?.bidder_name || "Someone");

        subject = `💰 New bid on ${bidAthleteNameEscaped} in ${escapeHtml(leagueName)}`;
        htmlContent = `
          <h2>💰 New Bid Placed!</h2>
          <p><strong>${bidderName}</strong> has bid <strong>${parseInt(data?.bid_amount) || 0} FC</strong> on <strong>${bidAthleteNameEscaped}</strong>.</p>
          <p>Will you outbid them?</p>
          <p><a href="${Deno.env.get("VITE_APP_URL") || "https://grapplingleague.info"}/draft/${league_id}" style="display: inline-block; background: #d4af37; color: #000; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold;">Join Draft Room</a></p>
        `;
        break;

      default:
        console.error("Unknown notification type:", type);
        return new Response(JSON.stringify({ error: "Unknown notification type" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
    }

    // Wrap in email template
    const fullHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #0a0a0a; color: #ffffff; padding: 40px 20px; margin: 0;">
        <div style="max-width: 600px; margin: 0 auto; background: #141414; border-radius: 12px; padding: 32px; border: 1px solid #262626;">
          <div style="text-align: center; margin-bottom: 24px;">
            <h1 style="color: #d4af37; font-size: 24px; margin: 0;">Fantasy BJJ</h1>
          </div>
          ${htmlContent}
          <hr style="border: none; border-top: 1px solid #262626; margin: 32px 0;">
          <p style="color: #666; font-size: 12px; text-align: center;">
            You're receiving this because you're a member of ${leagueName}.<br>
            <a href="${Deno.env.get("VITE_APP_URL") || "https://grapplingleague.info"}" style="color: #d4af37;">grapplingleague.info</a>
          </p>
        </div>
      </body>
      </html>
    `;

    // Helper function to add delay
    const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

    // Send emails to all recipients with rate limiting (2 req/sec max for Resend)
    let successful = 0;
    let failed = 0;
    const errors: string[] = [];

    for (let i = 0; i < recipients.length; i++) {
      const recipient = recipients[i];
      
      // Add 500ms delay between calls to stay under Resend's 2 req/sec limit
      if (i > 0) {
        await delay(500);
      }

      try {
        const { data, error } = await resend.emails.send({
          from: "Fantasy BJJ <noreply@grapplingleague.info>",
          to: [recipient.email],
          subject,
          html: fullHtml,
        });

        if (error) {
          console.error(`Failed to send to ${recipient.email}:`, error);
          errors.push(`${recipient.email}: ${error.message}`);
          failed++;
        } else {
          console.log(`Sent to ${recipient.email}, id: ${data?.id}`);
          successful++;
        }
      } catch (err: any) {
        console.error(`Exception sending to ${recipient.email}:`, err);
        errors.push(`${recipient.email}: ${err.message}`);
        failed++;
      }
    }

    console.log(`Sent ${successful} emails, ${failed} failed`);
    if (errors.length > 0) {
      console.log(`Errors: ${errors.join(', ')}`);
    }
    return new Response(
      JSON.stringify({ sent: successful, failed, total: recipients.length }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error: any) {
    console.error("Error sending notifications:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
};

serve(handler);
