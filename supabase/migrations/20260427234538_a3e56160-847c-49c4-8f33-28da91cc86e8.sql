
-- Admin notifications table
CREATE TABLE public.admin_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  type text NOT NULL DEFAULT 'payment',
  title text NOT NULL,
  message text NOT NULL,
  payment_id uuid,
  user_id uuid,
  read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.admin_notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage notifications"
ON public.admin_notifications
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

-- Realtime
ALTER TABLE public.admin_notifications REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.admin_notifications;

-- Trigger: insert notification when payment becomes approved
CREATE OR REPLACE FUNCTION public.notify_admin_on_payment()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'approved' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM NEW.status) THEN
    INSERT INTO public.admin_notifications (type, title, message, payment_id, user_id)
    VALUES (
      'payment',
      'Novo pagamento recebido',
      COALESCE(NEW.name, NEW.email) || ' pagou R$ ' || to_char((NEW.amount_cents/100.0), 'FM999999990.00') || ' (' || NEW.plan_tier || ')',
      NEW.id,
      NEW.user_id
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_admin_payment ON public.mp_payments;
CREATE TRIGGER trg_notify_admin_payment
AFTER INSERT OR UPDATE OF status ON public.mp_payments
FOR EACH ROW EXECUTE FUNCTION public.notify_admin_on_payment();

-- Storage bucket for custom notification sound
INSERT INTO storage.buckets (id, name, public)
VALUES ('notification-sounds', 'notification-sounds', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public read notification sounds"
ON storage.objects FOR SELECT
USING (bucket_id = 'notification-sounds');

CREATE POLICY "Admins upload notification sounds"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'notification-sounds' AND public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "Admins update notification sounds"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'notification-sounds' AND public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "Admins delete notification sounds"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'notification-sounds' AND public.has_role(auth.uid(), 'admin'::public.app_role));
