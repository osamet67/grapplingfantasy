import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "https://esm.sh/resend@2.0.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    console.log("Checking for nominations expiring within 1 hour...");

    // Find active nominations that:
    // - Expire within the next hour
    // - Haven't had their 1-hour warning sent yet
    const oneHourFromNow = new Date(Date.now() + 60 * 60 * 1000).toISOString();
    const now = new Date().toISOString();

    const { data: nominations, error: nomError } = await supabase
      .from("draft_nominations")
      .select(`
        id,
        league_id,
        athlete_id,
        current_bid,
        leading_member_id,
        expires_at,
        athletes (name),
        leagues (name)
      `)
      .eq("status", "active")
      .eq("one_hour_warning_sent", false)
      .lte("expires_at", oneHourFromNow)
      .gt("expires_at", now);

    if (nomError) {
      console.error("Error fetching nominations:", nomError);
      throw nomError;
    }

    if (!nominations || nominations.length === 0) {
      console.log("No nominations needing 1-hour warning");
      return new Response(
        JSON.stringify({ message: "No warnings needed", checked: 0 }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`Found ${nominations.length} nominations needing 1-hour warning`);

    let totalSent = 0;
    let totalFailed = 0;

    // Helper function to add delay for rate limiting
    const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

    for (const nomination of nominations) {
      const leagueName = (nomination.leagues as any)?.name || "Unknown League";
      const athleteName = (nomination.athletes as any)?.name || "Unknown Athlete";
      const expiresAt = new Date(nomination.expires_at!);
      const minutesLeft = Math.round((expiresAt.getTime() - Date.now()) / 60000);

      console.log(`Processing warning for ${athleteName} in ${leagueName}, ${minutesLeft} minutes left`);

      // Get all league members with their profile emails
      const { data: members, error: membersError } = await supabase
        .from("league_members")
        .select("user_id, team_name, profiles(email, name)")
        .eq("league_id", nomination.league_id);

      if (membersError || !members) {
        console.error("Error fetching members:", membersError);
        continue;
      }

      // Get the leading bidder's team name
      let leadingTeamName = "Unknown";
      if (nomination.leading_member_id) {
        const leadingMember = members.find((m: any) => m.id === nomination.leading_member_id);
        if (leadingMember) {
          leadingTeamName = leadingMember.team_name;
        }
      }

      const recipients = members
        ?.filter((m: any) => m.profiles?.email)
        .map((m: any) => ({
          email: m.profiles.email,
          name: m.profiles.name || m.team_name,
        })) || [];

      if (recipients.length === 0) {
        console.log("No recipients for this league");
        continue;
      }

      const subject = `⏰ 1 Hour Left! Bidding on ${athleteName} ending soon`;
      const htmlContent = `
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
            <h2 style="color: #ff6b6b;">⏰ Less Than 1 Hour Left!</h2>
            <p>Bidding on <strong style="color: #d4af37;">${athleteName}</strong> in <strong>${leagueName}</strong> is ending soon!</p>
            <div style="background: #1a1a1a; border-radius: 8px; padding: 16px; margin: 20px 0; border-left: 4px solid #d4af37;">
              <p style="margin: 0 0 8px 0;"><strong>Current Bid:</strong> ${nomination.current_bid} FC</p>
              <p style="margin: 0 0 8px 0;"><strong>Leading Bidder:</strong> ${leadingTeamName}</p>
              <p style="margin: 0;"><strong>Time Remaining:</strong> ~${minutesLeft} minutes</p>
            </div>
            <p>Don't miss your chance to outbid!</p>
            <p style="text-align: center; margin: 24px 0;">
              <a href="${Deno.env.get("VITE_APP_URL") || "https://grapplingleague.info"}/draft/${nomination.league_id}" style="display: inline-block; background: #d4af37; color: #000; padding: 14px 28px; text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 16px;">Place Your Bid Now</a>
            </p>
            <hr style="border: none; border-top: 1px solid #262626; margin: 32px 0;">
            <p style="color: #666; font-size: 12px; text-align: center;">
              You're receiving this because you're a member of ${leagueName}.<br>
              <a href="${Deno.env.get("VITE_APP_URL") || "https://grapplingleague.info"}" style="color: #d4af37;">grapplingleague.info</a>
            </p>
          </div>
        </body>
        </html>
      `;

      // Send emails with rate limiting
      for (let i = 0; i < recipients.length; i++) {
        const recipient = recipients[i];
        
        if (i > 0) {
          await delay(500); // 500ms delay to respect Resend rate limit
        }

        try {
          const { error } = await resend.emails.send({
            from: "Fantasy BJJ <noreply@grapplingleague.info>",
            to: [recipient.email],
            subject,
            html: htmlContent,
          });

          if (error) {
            console.error(`Failed to send to ${recipient.email}:`, error);
            totalFailed++;
          } else {
            console.log(`Sent 1-hour warning to ${recipient.email}`);
            totalSent++;
          }
        } catch (err: any) {
          console.error(`Exception sending to ${recipient.email}:`, err);
          totalFailed++;
        }
      }

      // Mark the nomination as having sent the 1-hour warning
      const { error: updateError } = await supabase
        .from("draft_nominations")
        .update({ one_hour_warning_sent: true })
        .eq("id", nomination.id);

      if (updateError) {
        console.error("Error marking warning as sent:", updateError);
      } else {
        console.log(`Marked nomination ${nomination.id} as warned`);
      }
    }

    console.log(`Completed: ${totalSent} emails sent, ${totalFailed} failed`);

    return new Response(
      JSON.stringify({ 
        message: "Warnings processed", 
        nominations: nominations.length,
        emailsSent: totalSent,
        emailsFailed: totalFailed 
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: any) {
    console.error("Error in check-bidding-warnings:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
};

serve(handler);
