-- Tabela de configuração dos planos do Mercado Pago
CREATE TABLE public.mp_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tier text NOT NULL UNIQUE CHECK (tier IN ('basic','intermediate','master')),
  name text NOT NULL,
  price_cents integer NOT NULL DEFAULT 0,
  duration_days integer NOT NULL DEFAULT 30,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.mp_plans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active plans"
  ON public.mp_plans FOR SELECT
  USING (is_active = true OR has_role(auth.uid(),'admin'));

CREATE POLICY "Admins manage plans"
  ON public.mp_plans FOR ALL
  USING (has_role(auth.uid(),'admin'))
  WITH CHECK (has_role(auth.uid(),'admin'));

-- Canais incluídos por plano
CREATE TABLE public.mp_plan_channels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id uuid NOT NULL REFERENCES public.mp_plans(id) ON DELETE CASCADE,
  channel_id uuid NOT NULL REFERENCES public.channels(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (plan_id, channel_id)
);

ALTER TABLE public.mp_plan_channels ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view plan channels"
  ON public.mp_plan_channels FOR SELECT USING (true);

CREATE POLICY "Admins manage plan channels"
  ON public.mp_plan_channels FOR ALL
  USING (has_role(auth.uid(),'admin'))
  WITH CHECK (has_role(auth.uid(),'admin'));

-- Pagamentos / assinaturas dos clientes
CREATE TABLE public.mp_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid,
  email text NOT NULL,
  name text NOT NULL,
  plan_tier text NOT NULL,
  amount_cents integer NOT NULL,
  mp_preference_id text,
  mp_payment_id text UNIQUE,
  status text NOT NULL DEFAULT 'pending', -- pending|approved|rejected
  paid_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.mp_payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins view all payments"
  ON public.mp_payments FOR SELECT USING (has_role(auth.uid(),'admin'));

CREATE POLICY "Users view own payments"
  ON public.mp_payments FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Admins manage payments"
  ON public.mp_payments FOR ALL
  USING (has_role(auth.uid(),'admin'))
  WITH CHECK (has_role(auth.uid(),'admin'));

-- Trigger updated_at
CREATE TRIGGER trg_mp_plans_updated
  BEFORE UPDATE ON public.mp_plans
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER trg_mp_payments_updated
  BEFORE UPDATE ON public.mp_payments
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Planos padrão
INSERT INTO public.mp_plans (tier,name,price_cents,duration_days) VALUES
  ('basic','Básico',2990,30),
  ('intermediate','Intermediário',4990,30),
  ('master','Master',9990,30);