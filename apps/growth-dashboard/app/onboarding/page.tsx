// app/onboarding/page.tsx
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase/client";

// URL do app jarvis-core — é lá que o usuário cria/gerencia organizações
// desde a integração. Este app só consome `profiles.active_organization_id`
// (mesmo banco de dados agora), nunca cria organização por conta própria.
const CORE_URL = process.env.NEXT_PUBLIC_CORE_URL || "http://localhost:3000";

export default function OnboardingRedirectPage() {
  const router = useRouter();
  const [status, setStatus] = useState<"checking" | "redirecting">("checking");

  useEffect(() => {
    async function check() {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) {
        router.push("/login");
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("active_organization_id")
        .eq("id", userData.user.id)
        .single();

      if (profile?.active_organization_id) {
        // Já tem organização ativa (criada no Jarvis Core) — segue pro dashboard
        router.push("/");
      } else {
        // Sem organização ainda — precisa criar no Jarvis Core primeiro
        setStatus("redirecting");
        window.location.href = `${CORE_URL}/onboarding`;
      }
    }
    check();
  }, [router]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-bg px-6 text-center">
      <Loader2 className="h-6 w-6 animate-spin text-muted" />
      <p className="text-sm text-muted">
        {status === "checking"
          ? "Verificando sua organização..."
          : "Você ainda não tem uma organização — redirecionando para o Jarvis Core para criar uma..."}
      </p>
    </div>
  );
}
