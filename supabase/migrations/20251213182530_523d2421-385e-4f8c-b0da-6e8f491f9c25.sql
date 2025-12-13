-- Remove remaining unique constraints on video_views
DROP INDEX IF EXISTS idx_video_views_user_unique;