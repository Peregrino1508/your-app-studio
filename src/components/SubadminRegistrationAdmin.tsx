import { useState } from "react";
import { ShieldPlus, Eye, EyeOff, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { z } from "zod";

const schema = z.object({
  firstName: z.string().min(2, "Nome deve ter pelo menos 2 caracteres"),
  lastName: z.string().min(2, "Sobrenome deve ter pelo menos 2 caracteres"),
  email: z.string().email("Email inválido"),
  phone: z.string().optional(),
  address: z.string().optional(),
  cep: z.string().optional(),
  neighborhood: z.string().optional(),
  state: z.string().max(2, "Estado inválido").optional(),
  password: z.string().min(6, "Senha deve ter pelo menos 6 caracteres"),
  confirmPassword: z.string(),
}).refine((d) => d.password === d.confirmPassword, {
  message: "As senhas não coincidem",
  path: ["confirmPassword"],
});

type FormData = z.infer<typeof schema>;

const empty: FormData = {
  firstName: "", lastName: "", email: "", phone: "",
  address: "", cep: "", neighborhood: "", state: "",
  password: "", confirmPassword: "",
};

const SubadminRegistrationAdmin = () => {
  const [open, setOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showPwd, setShowPwd] = useState(false);
  const [showPwd2, setShowPwd2] = useState(false);
  const [formData, setFormData] = useState<FormData>(empty);
  const [errors, setErrors] = useState<Partial<Record<keyof FormData, string>>>({});

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((p) => ({ ...p, [name]: value }));
    if (errors[name as keyof FormData]) {
      setErrors((p) => ({ ...p, [name]: undefined }));
    }
  };

  const formatPhone = (v: string) => {
    const n = v.replace(/\D/g, "");
    if (n.length <= 2) return n;
    if (n.length <= 7) return `(${n.slice(0, 2)}) ${n.slice(2)}`;
    return `(${n.slice(0, 2)}) ${n.slice(2, 7)}-${n.slice(7, 11)}`;
  };
  const formatCep = (v: string) => {
    const n = v.replace(/\D/g, "");
    if (n.length <= 5) return n;
    return `${n.slice(0, 5)}-${n.slice(5, 8)}`;
  };

  const reset = () => { setFormData(empty); setErrors({}); };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    const result = schema.safeParse(formData);
    if (!result.success) {
      const f: Partial<Record<keyof FormData, string>> = {};
      result.error.errors.forEach((er) => {
        if (er.path[0]) f[er.path[0] as keyof FormData] = er.message;
      });
      setErrors(f);
      return;
    }

    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("admin-create-user", {
        body: {
          email: formData.email,
          password: formData.password,
          firstName: formData.firstName,
          lastName: formData.lastName,
          phone: formData.phone || null,
          address: formData.address || null,
          cep: formData.cep || null,
          neighborhood: formData.neighborhood || null,
          state: formData.state ? formData.state.toUpperCase() : null,
          role: "subadmin",
        },
      });
      if (error) throw error;
      if (data?.error) {
        toast({ title: "Erro ao cadastrar admin", description: data.error, variant: "destructive" });
        return;
      }
      toast({
        title: "Admin cadastrado!",
        description: `${formData.firstName} ${formData.lastName} foi criado como subadmin.`,
      });
      reset();
      setOpen(false);
    } catch (err: any) {
      console.error(err);
      toast({
        title: "Erro ao cadastrar admin",
        description: err?.message || "Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (o) reset(); }}>
      <DialogTrigger asChild>
        <Button variant="outline" className="w-full justify-start gap-3">
          <ShieldPlus className="w-5 h-5" />
          <span>Cad Admin</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldPlus className="w-5 h-5" />
            Cadastrar Novo Admin
          </DialogTitle>
          <DialogDescription>
            O novo admin terá acesso ao painel administrativo (subadmin).
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-4" autoComplete="off">
          <input type="text" name="fakeusernameremembered" autoComplete="username" style={{ display: "none" }} tabIndex={-1} aria-hidden="true" />
          <input type="password" name="fakepasswordremembered" autoComplete="new-password" style={{ display: "none" }} tabIndex={-1} aria-hidden="true" />

          <div className="space-y-2">
            <Label htmlFor="sa-firstName">Nome *</Label>
            <Input id="sa-firstName" name="firstName" value={formData.firstName} onChange={handleChange} placeholder="João" className={errors.firstName ? "border-destructive" : ""} />
            {errors.firstName && <p className="text-xs text-destructive">{errors.firstName}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="sa-lastName">Sobrenome *</Label>
            <Input id="sa-lastName" name="lastName" value={formData.lastName} onChange={handleChange} placeholder="Silva" className={errors.lastName ? "border-destructive" : ""} />
            {errors.lastName && <p className="text-xs text-destructive">{errors.lastName}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="sa-email">Email *</Label>
            <Input id="sa-email" name="email" type="email" value={formData.email} onChange={handleChange} placeholder="admin@email.com" autoComplete="off" className={errors.email ? "border-destructive" : ""} />
            {errors.email && <p className="text-xs text-destructive">{errors.email}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="sa-phone">Telefone com DDD</Label>
            <Input id="sa-phone" name="phone" value={formData.phone}
              onChange={(e) => setFormData((p) => ({ ...p, phone: formatPhone(e.target.value) }))}
              placeholder="(11) 99999-9999" maxLength={15} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="sa-address">Endereço</Label>
            <Input id="sa-address" name="address" value={formData.address} onChange={handleChange} placeholder="Rua, número" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="sa-cep">CEP</Label>
              <Input id="sa-cep" name="cep" value={formData.cep}
                onChange={(e) => setFormData((p) => ({ ...p, cep: formatCep(e.target.value) }))}
                placeholder="00000-000" maxLength={9} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="sa-neighborhood">Bairro</Label>
              <Input id="sa-neighborhood" name="neighborhood" value={formData.neighborhood} onChange={handleChange} placeholder="Centro" maxLength={100} />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="sa-state">Estado (UF)</Label>
            <Input id="sa-state" name="state" value={formData.state}
              onChange={(e) => setFormData((p) => ({ ...p, state: e.target.value.toUpperCase() }))}
              placeholder="SP" maxLength={2} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="sa-password">Senha *</Label>
            <div className="relative">
              <Input id="sa-password" name="password" type={showPwd ? "text" : "password"}
                value={formData.password} onChange={handleChange}
                placeholder="Mínimo 6 caracteres" autoComplete="new-password"
                className={errors.password ? "border-destructive pr-10" : "pr-10"} />
              <button type="button" onClick={() => setShowPwd(!showPwd)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {errors.password && <p className="text-xs text-destructive">{errors.password}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="sa-confirmPassword">Confirmar Senha *</Label>
            <div className="relative">
              <Input id="sa-confirmPassword" name="confirmPassword" type={showPwd2 ? "text" : "password"}
                value={formData.confirmPassword} onChange={handleChange}
                placeholder="Repita a senha" autoComplete="new-password"
                className={errors.confirmPassword ? "border-destructive pr-10" : "pr-10"} />
              <button type="button" onClick={() => setShowPwd2(!showPwd2)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                {showPwd2 ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {errors.confirmPassword && <p className="text-xs text-destructive">{errors.confirmPassword}</p>}
          </div>

          <div className="flex gap-2 pt-4">
            <Button type="button" variant="outline" onClick={() => setOpen(false)} className="flex-1">
              Cancelar
            </Button>
            <Button type="submit" disabled={isLoading} className="flex-1">
              {isLoading ? (<><Loader2 className="w-4 h-4 mr-2 animate-spin" />Cadastrando...</>) : "Cadastrar Admin"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default SubadminRegistrationAdmin;
