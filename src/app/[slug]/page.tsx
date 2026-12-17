"use client";

import { Suspense, useEffect, useState } from "react";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { TEXTO_RODAPE } from "@/lib/marca";

type WhatsappExtra = {
  rotulo: string;
  numero: string;
  mensagem?: string;
};

type Loja = {
  id: number;
  user_id: string | null;
  nome: string;
  slug: string | null;
  whatsapp: string;
  whatsapp_rotulo: string | null;
  whatsapp_mensagem: string | null;
  whatsapps_extras: WhatsappExtra[] | null;
  descricao: string | null;
  cor_primaria: string | null;
  instagram: string | null;
  endereco: string | null;
  horario_funcionamento: string | null;
  logo_url: string | null;
};

type Produto = {
  id: number;
  loja_id: number;
  nome: string;
  descricao: string | null;
  preco: number;
  imagem_url: string | null;
};

function limparNumeroWhatsapp(numero: string) {
  const apenasDigitos = numero.replace(/\D/g, "");
  if (apenasDigitos.length <= 11 && !apenasDigitos.startsWith("55")) {
    return `55${apenasDigitos}`;
  }
  return apenasDigitos;
}

function formatarUrlInstagram(instagram: string) {
  const valor = instagram.trim();
  if (valor.startsWith("http://") || valor.startsWith("https://")) {
    return valor;
  }
  const arroba = valor.replace(/^@/, "");
  return `https://instagram.com/${arroba}`;
}

function formatarPreco(valor: number) {
  return valor.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function MiniSiteLojaConteudo() {
  export default function MiniSiteLoja() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
          <p className="text-sm font-medium text-slate-500">Carregando...</p>
        </main>
      }
    >
      <MiniSiteLojaConteudo />
    </Suspense>
  );
}
export default function MiniSiteLoja() {
  const params = useParams();
  const slug = typeof params.slug === "string" ? params.slug : "";

  const [loja, setLoja] = useState<Loja | null>(null);
  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [permiteProdutos, setPermiteProdutos] = useState(false);
  const [contaDesativada, setContaDesativada] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [naoEncontrada, setNaoEncontrada] = useState(false);

  useEffect(() => {
    if (!slug) return;
    carregarMiniSite(slug);
  }, [slug]);

  async function carregarMiniSite(slugLoja: string) {
    setCarregando(true);
    setNaoEncontrada(false);
    setContaDesativada(false);
    setPermiteProdutos(false);

    const { data: dadosLoja, error: erroLoja } = await supabase
      .from("lojas")
      .select("*")
      .eq("slug", slugLoja)
      .maybeSingle();

    if (erroLoja || !dadosLoja) {
      setNaoEncontrada(true);
      setCarregando(false);
      return;
    }

    // Verifica o plano e se a conta do dono da loja está ativa
    let liberadoProdutos = false;
    if (dadosLoja.user_id) {
      const { data: dadosPerfil } = await supabase
        .from("perfis")
        .select("ativo, permite_produtos")
        .eq("id", dadosLoja.user_id)
        .maybeSingle();

      if (dadosPerfil && !dadosPerfil.ativo) {
        setContaDesativada(true);
        setCarregando(false);
        return;
      }

      liberadoProdutos = Boolean(dadosPerfil?.permite_produtos);
    }

    setLoja(dadosLoja);
    setPermiteProdutos(liberadoProdutos);

    if (liberadoProdutos) {
      const { data: dadosProdutos } = await supabase
        .from("produtos")
        .select("*")
        .eq("loja_id", dadosLoja.id)
        .order("id", { ascending: false });

      setProdutos(dadosProdutos || []);
    } else {
      setProdutos([]);
    }

    setCarregando(false);
  }

  if (carregando) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <p className="text-sm font-medium text-slate-500">Carregando...</p>
      </main>
    );
  }

  if (contaDesativada) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-slate-50 p-6 text-center">
        <div className="max-w-sm rounded-2xl border border-slate-200/80 bg-white p-8 shadow-sm">
          <h1 className="text-xl font-bold text-slate-900">
            Página temporariamente indisponível
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Este mini site está pausado no momento. Tente novamente mais tarde.
          </p>
        </div>
      </main>
    );
  }

  if (naoEncontrada || !loja) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-slate-50 p-6 text-center">
        <div className="max-w-sm rounded-2xl border border-slate-200/80 bg-white p-8 shadow-sm">
          <h1 className="text-xl font-bold text-slate-900">
            Loja não encontrada
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Verifique se o link digitado está correto.
          </p>
        </div>
      </main>
    );
  }

  const cor = loja.cor_primaria || "#0f172a";
  const whatsappLimpo = limparNumeroWhatsapp(loja.whatsapp);
  const rotuloPrincipal = loja.whatsapp_rotulo?.trim() || "WhatsApp";
  const mensagemPrincipal =
    loja.whatsapp_mensagem?.trim() ||
    `Olá! Vim pelo seu mini site (${loja.nome}) e gostaria de mais informações.`;
  const linkWhatsappGeral = `https://wa.me/${whatsappLimpo}?text=${encodeURIComponent(
    mensagemPrincipal
  )}`;

  const extras = Array.isArray(loja.whatsapps_extras)
    ? loja.whatsapps_extras.filter((w) => w.numero && w.numero.trim() !== "")
    : [];

  const linkGoogleMaps = loja.endereco
    ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
        loja.endereco
      )}`
    : null;

  const linkAppleMaps = loja.endereco
    ? `https://maps.apple.com/?daddr=${encodeURIComponent(loja.endereco)}`
    : null;

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 text-slate-900">
      <div className="mx-auto max-w-md">
        {/* Cabeçalho da loja */}
        <header className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xs">
          <div className="h-20 w-full" style={{ backgroundColor: cor }} />

          <div className="flex flex-col items-center px-6 pb-6 text-center">
            {loja.logo_url ? (
              <img
                src={loja.logo_url}
                alt={loja.nome}
                className="-mt-12 h-24 w-24 rounded-full border-4 border-white object-cover shadow-md"
              />
            ) : (
              <div
                className="-mt-12 flex h-24 w-24 items-center justify-center rounded-full border-4 border-white text-3xl font-bold text-white shadow-md"
                style={{ backgroundColor: cor }}
              >
                {loja.nome.charAt(0).toUpperCase()}
              </div>
            )}

            <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
              {loja.nome}
            </h1>

            {loja.descricao && (
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {loja.descricao}
              </p>
            )}

            {loja.horario_funcionamento && (
              <p className="mt-3 inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                {loja.horario_funcionamento}
              </p>
            )}
          </div>
        </header>

        {/* Botões de contato e links */}
        <section className="mt-5 flex flex-col gap-3">
          <a
            href={linkWhatsappGeral}
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full items-center justify-center rounded-2xl border border-slate-200/80 bg-white px-5 py-4 text-sm font-semibold text-slate-800 shadow-xs transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-sm"
          >
            {rotuloPrincipal}
          </a>

          {extras.map((extra, idx) => {
            const numeroLimpo = limparNumeroWhatsapp(extra.numero);
            const rotulo = extra.rotulo?.trim() || "WhatsApp";
            const mensagemExtra =
              extra.mensagem?.trim() ||
              `Olá! Vim pelo mini site (${loja.nome}) e gostaria de falar com ${rotulo}.`;
            const linkExtra = `https://wa.me/${numeroLimpo}?text=${encodeURIComponent(
              mensagemExtra
            )}`;

            return (
              <a
                key={idx}
                href={linkExtra}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center rounded-2xl border border-slate-200/80 bg-white px-5 py-4 text-sm font-semibold text-slate-800 shadow-xs transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-sm"
              >
                {rotulo}
              </a>
            );
          })}

          {loja.instagram && (
            <a
              href={formatarUrlInstagram(loja.instagram)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-center rounded-2xl border border-slate-200/80 bg-white px-5 py-4 text-sm font-semibold text-slate-800 shadow-xs transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-sm"
            >
              Instagram ({loja.instagram})
            </a>
          )}

          {linkGoogleMaps && linkAppleMaps && (
            <div className="grid grid-cols-2 gap-3">
              <a
                href={linkGoogleMaps}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center rounded-2xl border border-slate-200/80 bg-white px-4 py-4 text-xs font-semibold text-slate-800 shadow-xs transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-sm"
              >
                Google Maps
              </a>
              <a
                href={linkAppleMaps}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center rounded-2xl border border-slate-200/80 bg-white px-4 py-4 text-xs font-semibold text-slate-800 shadow-xs transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-sm"
              >
                Mapas (iPhone)
              </a>
            </div>
          )}
        </section>

        {/* Catálogo de produtos / serviços (somente plano Completo) */}
        {permiteProdutos && produtos.length > 0 && (
          <section className="mt-8">
            <h2 className="mb-4 text-center text-sm font-bold uppercase tracking-wider text-slate-500">
              Catálogo
            </h2>

            <div className="flex flex-col gap-3.5">
              {produtos.map((produto) => {
                const linkWhatsappProduto = `https://wa.me/${whatsappLimpo}?text=${encodeURIComponent(
                  `Olá! Vi "${produto.nome}" (${formatarPreco(
                    Number(produto.preco)
                  )}) no seu mini site e gostaria de mais informações.`
                )}`;

                return (
                  <article
                    key={produto.id}
                    className="flex gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs transition hover:border-slate-300"
                  >
                    {produto.imagem_url ? (
                      <img
                        src={produto.imagem_url}
                        alt={produto.nome}
                        className="h-24 w-24 shrink-0 rounded-xl object-cover"
                      />
                    ) : (
                      <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-[11px] font-medium text-slate-400">
                        Sem foto
                      </div>
                    )}

                    <div className="flex flex-1 flex-col justify-between">
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">
                          {produto.nome}
                        </h3>
                        {produto.descricao && (
                          <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                            {produto.descricao}
                          </p>
                        )}
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-2">
                        <span
                          className="text-sm font-bold"
                          style={{ color: cor }}
                        >
                          {formatarPreco(Number(produto.preco))}
                        </span>

                        <a
                          href={linkWhatsappProduto}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded-xl px-3 py-1.5 text-xs font-semibold text-white transition hover:opacity-90"
                          style={{ backgroundColor: cor }}
                        >
                          Pedir / Consultar
                        </a>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* Rodapé com endereço e marca GCR Links */}
        <footer className="mt-10 text-center text-xs text-slate-400">
          {loja.endereco && <p className="mb-1.5">{loja.endereco}</p>}
          <p className="font-medium text-slate-500">{TEXTO_RODAPE}</p>
        </footer>
      </div>
    </main>
  );
}