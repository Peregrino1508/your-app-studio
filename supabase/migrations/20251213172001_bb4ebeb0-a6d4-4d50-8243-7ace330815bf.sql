-- Table for tracking video views (unique per user or session)
CREATE TABLE public.video_views (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    video_id uuid REFERENCES public.videos(id) ON DELETE CASCADE NOT NULL,
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
    session_id text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    UNIQUE(video_id, user_id),
    UNIQUE(video_id, session_id)
);

-- Table for likes/dislikes (one per user per video)
CREATE TABLE public.video_reactions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    video_id uuid REFERENCES public.videos(id) ON DELETE CASCADE NOT NULL,
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    reaction_type text NOT NULL CHECK (reaction_type IN ('like', 'dislike')),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    UNIQUE(video_id, user_id)
);

-- Table for comments
CREATE TABLE public.video_comments (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    video_id uuid REFERENCES public.videos(id) ON DELETE CASCADE NOT NULL,
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    content text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);

-- Add view_count and like/dislike counts to videos table
ALTER TABLE public.videos 
ADD COLUMN view_count integer DEFAULT 0,
ADD COLUMN like_count integer DEFAULT 0,
ADD COLUMN dislike_count integer DEFAULT 0;

-- Enable RLS
ALTER TABLE public.video_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.video_reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.video_comments ENABLE ROW LEVEL SECURITY;

-- RLS Policies for video_views
CREATE POLICY "Anyone can insert views" ON public.video_views FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can view views" ON public.video_views FOR SELECT USING (true);

-- RLS Policies for video_reactions
CREATE POLICY "Authenticated users can insert reactions" ON public.video_reactions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Authenticated users can update their reactions" ON public.video_reactions FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Authenticated users can delete their reactions" ON public.video_reactions FOR DELETE USING (auth.uid() = user_id);
CREATE POLICY "Anyone can view reactions" ON public.video_reactions FOR SELECT USING (true);

-- RLS Policies for video_comments
CREATE POLICY "Authenticated users can insert comments" ON public.video_comments FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own comments" ON public.video_comments FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own comments" ON public.video_comments FOR DELETE USING (auth.uid() = user_id);
CREATE POLICY "Anyone can view comments" ON public.video_comments FOR SELECT USING (true);

-- Function to increment view count
CREATE OR REPLACE FUNCTION public.increment_view_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    UPDATE public.videos SET view_count = view_count + 1 WHERE id = NEW.video_id;
    RETURN NEW;
END;
$$;

-- Trigger to increment view count on insert
CREATE TRIGGER on_video_view_inserted
AFTER INSERT ON public.video_views
FOR EACH ROW EXECUTE FUNCTION public.increment_view_count();

-- Function to update reaction counts
CREATE OR REPLACE FUNCTION public.update_reaction_counts()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        IF NEW.reaction_type = 'like' THEN
            UPDATE public.videos SET like_count = like_count + 1 WHERE id = NEW.video_id;
        ELSE
            UPDATE public.videos SET dislike_count = dislike_count + 1 WHERE id = NEW.video_id;
        END IF;
        RETURN NEW;
    ELSIF TG_OP = 'UPDATE' THEN
        IF OLD.reaction_type = 'like' AND NEW.reaction_type = 'dislike' THEN
            UPDATE public.videos SET like_count = like_count - 1, dislike_count = dislike_count + 1 WHERE id = NEW.video_id;
        ELSIF OLD.reaction_type = 'dislike' AND NEW.reaction_type = 'like' THEN
            UPDATE public.videos SET dislike_count = dislike_count - 1, like_count = like_count + 1 WHERE id = NEW.video_id;
        END IF;
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        IF OLD.reaction_type = 'like' THEN
            UPDATE public.videos SET like_count = like_count - 1 WHERE id = OLD.video_id;
        ELSE
            UPDATE public.videos SET dislike_count = dislike_count - 1 WHERE id = OLD.video_id;
        END IF;
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$;

-- Triggers for reaction counts
CREATE TRIGGER on_reaction_change
AFTER INSERT OR UPDATE OR DELETE ON public.video_reactions
FOR EACH ROW EXECUTE FUNCTION public.update_reaction_counts();