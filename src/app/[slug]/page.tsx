import type { Metadata } from "next";
import { connection } from "next/server";
import { createClient } from "@supabase/supabase-js";
import MiniSiteLoja from "./MiniSiteLoja";

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await connection();
  const { slug } = await params;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    return { title: "Vitrine Digital" };
  }

  const supabase = createClient(supabaseUrl, supabaseAnonKey);

  const { data: loja } = await supabase
    .from("lojas")
    .select("nome, descricao, logo_url")
    .eq("slug", slug)
    .maybeSingle();

  if (!loja) {
    return {
      title: "Loja não encontrada",
      description: "Verifique se o link digitado está correto.",
    };
  }

  const titulo = loja.nome;
  const descricao =
    loja.descricao || `Confira os produtos e contatos de ${loja.nome}.`;

  return {
    title: titulo,
    description: descricao,
    openGraph: {
      title: titulo,
      description: descricao,
      images: loja.logo_url ? [{ url: loja.logo_url }] : [],
      type: "website",
    },
    twitter: {
      card: "summary",
      title: titulo,
      description: descricao,
      images: loja.logo_url ? [loja.logo_url] : [],
    },
  };
}

export default function Page() {
  return <MiniSiteLoja />;
}