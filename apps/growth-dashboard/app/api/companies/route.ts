// app/api/companies/route.ts
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/server";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      userId, // auth.uid() do usuário logado, vem do client
      name,
      productName,
      productDescription,
      targetAudience,
      targetAudienceDescription,
      mainOffer,
      monthlyBudget,
    } = body;

    if (!userId || !name) {
      return NextResponse.json(
        { error: "userId e name (nome da empresa) são obrigatórios" },
        { status: 400 }
      );
    }

    // 1. Cria a empresa
    const { data: company, error: companyError } = await supabaseAdmin
      .from("companies")
      .insert({
        name,
        product_name: productName || null,
        product_description: productDescription || null,
        target_audience: targetAudience || null,
        target_audience_description: targetAudienceDescription || null,
        main_offer: mainOffer || null,
        monthly_budget: monthlyBudget || 0,
      })
      .select()
      .single();

    if (companyError || !company) {
      return NextResponse.json(
        { error: companyError?.message || "Erro ao criar empresa" },
        { status: 500 }
      );
    }

    // 2. Vincula a empresa ao profile do usuário
    const { error: profileError } = await supabaseAdmin
      .from("profiles")
      .update({ company_id: company.id, role: "owner" })
      .eq("id", userId);

    if (profileError) {
      return NextResponse.json({ error: profileError.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, company });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro inesperado" },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const userId = searchParams.get("userId");

  if (!userId) {
    return NextResponse.json({ error: "userId é obrigatório" }, { status: 400 });
  }

  const { data: profile, error: profileError } = await supabaseAdmin
    .from("profiles")
    .select("company_id")
    .eq("id", userId)
    .single();

  if (profileError || !profile?.company_id) {
    return NextResponse.json({ company: null });
  }

  const { data: company } = await supabaseAdmin
    .from("companies")
    .select("*")
    .eq("id", profile.company_id)
    .single();

  return NextResponse.json({ company: company || null });
}
