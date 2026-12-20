import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

// 1. Impede o Next.js e a Vercel de guardarem a resposta em cache.
// Sem isso, a Vercel devolveria um "{ ok: true }" antigo sem nunca acordar o Supabase!
//export const dynamic = "force-dynamic";

export async function GET() {
  try {
    // 2. Lê as variáveis de ambiente (apenas a chave pública anon, NUNCA a service_role).
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseAnonKey) {
      return NextResponse.json(
        { ok: false, erro: "Variáveis de ambiente do Supabase não configuradas." },
        { status: 500 }
      );
    }

    // 3. Cria o cliente do Supabase só para essa requisição.
    const supabase = createClient(supabaseUrl, supabaseAnonKey);

    // 4. Consulta super leve: lê apenas a coluna "id" de 1 linha da tabela health_check.
    const { error } = await supabase
      .from("health_check")
      .select("id")
      .limit(1);

    // 5. Se o banco retornar erro (ex.: pausado, RLS bloqueado, tabela inexistente), devolve status 500.
    if (error) {
      return NextResponse.json(
        { ok: false, erro: error.message },
        { status: 500 }
      );
    }

    // 6. Deu tudo certo! O banco respondeu.
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      { ok: false, erro: err instanceof Error ? err.message : "Erro inesperado" },
      { status: 500 }
    );
  }
}