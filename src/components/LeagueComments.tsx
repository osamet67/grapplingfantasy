import { useState, useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { MessageSquare, Send } from 'lucide-react';
import { format } from 'date-fns';
import DOMPurify from 'dompurify';

interface Comment {
  id: string;
  content: string;
  created_at: string;
  member_id: string;
  league_members: {
    team_name: string;
  } | null;
}

interface LeagueCommentsProps {
  leagueId: string;
  currentMemberId: string | undefined;
  currentMemberTeamName?: string;
}

export function LeagueComments({ leagueId, currentMemberId, currentMemberTeamName }: LeagueCommentsProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [posting, setPosting] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchComments();

    const channel = supabase
      .channel(`league-comments-${leagueId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'league_comments',
          filter: `league_id=eq.${leagueId}`,
        },
        async (payload) => {
          // Fetch the new comment with member info
          const { data } = await supabase
            .from('league_comments')
            .select('*, league_members(team_name)')
            .eq('id', payload.new.id)
            .single();
          
          if (data) {
            setComments((prev) => [...prev, data as unknown as Comment]);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [leagueId]);

  useEffect(() => {
    // Scroll to bottom when comments change
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [comments]);

  const fetchComments = async () => {
    const { data, error } = await supabase
      .from('league_comments')
      .select('*, league_members(team_name)')
      .eq('league_id', leagueId)
      .order('created_at', { ascending: true });

    if (error) {
      console.error('Error fetching comments:', error);
      return;
    }

    setComments((data as unknown as Comment[]) || []);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() || !currentMemberId || !user) return;

    setPosting(true);
    // SECURITY: Sanitize comment content to prevent XSS attacks
    const rawContent = newComment.trim();
    const sanitizedContent = DOMPurify.sanitize(rawContent, {
      ALLOWED_TAGS: [], // Strip all HTML tags
      ALLOWED_ATTR: [], // Strip all attributes
      KEEP_CONTENT: true, // Keep text content
    });

    try {
      const { error } = await supabase.from('league_comments').insert({
        league_id: leagueId,
        member_id: currentMemberId,
        content: sanitizedContent,
      });

      if (error) throw error;
      setNewComment('');

      // Send notification in background (don't block)
      // Also sanitize content in notification
      supabase.functions.invoke('send-notification', {
        body: {
          type: 'comment',
          league_id: leagueId,
          exclude_user_id: user.id,
          data: {
            content: sanitizedContent,
            poster_name: DOMPurify.sanitize(currentMemberTeamName || 'Someone', {
              ALLOWED_TAGS: [],
              ALLOWED_ATTR: [],
            }),
          },
        },
      }).catch(console.error);
    } catch (error: any) {
      toast({
        title: 'Error posting comment',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setPosting(false);
    }
  };

  return (
    <div className="card-elevated rounded-xl border border-border/50 overflow-hidden flex flex-col h-[400px]">
      <div className="p-4 border-b border-border/50">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-primary" />
          <h2 className="font-display text-lg tracking-wide">COMMENTS</h2>
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
        {comments.length === 0 ? (
          <p className="text-muted-foreground text-sm text-center py-4">
            No comments yet. Be the first to post!
          </p>
        ) : (
          comments.map((comment) => (
            <div key={comment.id} className="space-y-1">
              <div className="flex items-baseline gap-2">
                <span className="font-medium text-sm text-primary">
                  {comment.league_members?.team_name || 'Unknown'}
                </span>
                <span className="text-xs text-muted-foreground">
                  {format(new Date(comment.created_at), 'MMM d, h:mm a')}
                </span>
              </div>
              <p className="text-sm text-foreground/90 break-words">
                {/* SECURITY: Sanitize output as defense-in-depth, even though input is sanitized */}
                {DOMPurify.sanitize(comment.content, {
                  ALLOWED_TAGS: [],
                  ALLOWED_ATTR: [],
                  KEEP_CONTENT: true,
                })}
              </p>
            </div>
          ))
        )}
      </div>

      {currentMemberId && (
        <form onSubmit={handleSubmit} className="p-3 border-t border-border/50 flex gap-2">
          <Textarea
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder="Write a comment..."
            className="min-h-[60px] resize-none bg-secondary/50"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSubmit(e);
              }
            }}
          />
          <Button
            type="submit"
            size="icon"
            disabled={posting || !newComment.trim()}
            className="shrink-0"
          >
            <Send className="w-4 h-4" />
          </Button>
        </form>
      )}
    </div>
  );
}
