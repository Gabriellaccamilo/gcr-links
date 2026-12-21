"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { TEXTO_RODAPE } from "@/lib/marca";

type WhatsappExtra = {
  rotulo: string;
  numero: string;
  mensagem?: string;
};

type LinkExtra = {
  rotulo: string;
  url: string;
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
  links_extras: LinkExtra[] | null;
  descricao: string | null;
  diferenciais: string | null;
  cor_primaria: string | null;
  tema_padrao?: "claro" | "escuro" | null;
  instagram: string | null;
  endereco: string | null;
  horario_funcionamento: string | null;
  logo_url: string | null;
  permite_produtos: boolean;
  permite_links_extras: boolean;
  permite_filtros: boolean;
  permite_sacola: boolean;
  permite_tamanhos: boolean;
  permite_troca: boolean;
};

type Produto = {
  id: number;
  loja_id: number;
  nome: string;
  descricao: string | null;
  categoria: string | null;
  tamanhos: string | null;
  whatsapp_mensagem: string | null;
  preco: number;
  preco_parcelado: string | null;
  imagem_url: string | null;
  imagens_urls: string[] | null;
  disponivel: boolean;
  destaque?: boolean;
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

function obterFotosProduto(produto: Produto) {
  if (Array.isArray(produto.imagens_urls) && produto.imagens_urls.length > 0) {
    return produto.imagens_urls;
  }
  if (produto.imagem_url) {
    return [produto.imagem_url];
  }
  return [];
}

function obterMensagemProduto(produto: Produto) {
  if (produto.whatsapp_mensagem && produto.whatsapp_mensagem.trim() !== "") {
    return produto.whatsapp_mensagem.trim();
  }
  return `Olá! Vi "${produto.nome}" (${formatarPreco(
    Number(produto.preco),
  )}) na sua vitrine e gostaria de mais informações.`;
}

function escurecerHex(hex: string, percentual = 0.22) {
  const limpo = hex.replace("#", "");
  if (limpo.length !== 6) return hex;
  const r = Math.max(
    0,
    Math.round(parseInt(limpo.slice(0, 2), 16) * (1 - percentual)),
  );
  const g = Math.max(
    0,
    Math.round(parseInt(limpo.slice(2, 4), 16) * (1 - percentual)),
  );
  const b = Math.max(
    0,
    Math.round(parseInt(limpo.slice(4, 6), 16) * (1 - percentual)),
  );
  return `#${r.toString(16).padStart(2, "0")}${g
    .toString(16)
    .padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
}

function hexParaRgba(hex: string, alfa: number) {
  const limpo = hex.replace("#", "");
  if (limpo.length !== 6) return `rgba(15, 23, 42, ${alfa})`;
  const r = parseInt(limpo.slice(0, 2), 16);
  const g = parseInt(limpo.slice(2, 4), 16);
  const b = parseInt(limpo.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alfa})`;
}

// Ícones SVG minimalistas
function IconeWhatsapp({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
    </svg>
  );
}

function IconeInstagram({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

function IconeMapa({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
}

function IconeLinkExterno({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M15 3h6v6" />
      <path d="M10 14 21 3" />
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
    </svg>
  );
}

function IconeCompartilhar({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <line x1="8.59" x2="15.42" y1="13.51" y2="17.49" />
      <line x1="15.41" x2="8.59" y1="6.51" y2="10.49" />
    </svg>
  );
}

function SkeletonVitrine() {
  return (
    <main className="min-h-screen bg-slate-50 px-4 pb-24 pt-10">
      <div className="mx-auto max-w-md animate-pulse">
        {/* Cabeçalho Skeleton */}
        <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white">
          <div className="h-24 w-full bg-slate-200" />
          <div className="flex flex-col items-center px-6 pb-6">
            <div className="-mt-12 h-24 w-24 rounded-full border-4 border-white bg-slate-300" />
            <div className="mt-4 h-6 w-40 rounded-lg bg-slate-200" />
            <div className="mt-2 h-4 w-56 rounded-lg bg-slate-200" />
            <div className="mt-4 flex gap-2">
              <div className="h-6 w-20 rounded-full bg-slate-200" />
              <div className="h-6 w-24 rounded-full bg-slate-200" />
            </div>
          </div>
        </div>

        {/* Botões Skeleton */}
        <div className="mt-5 flex flex-col gap-3">
          <div className="h-14 w-full rounded-2xl bg-slate-200" />
          <div className="h-14 w-full rounded-2xl bg-slate-200" />
          <div className="h-14 w-full rounded-2xl bg-slate-200" />
        </div>

        {/* Cards Skeleton */}
        <div className="mt-8 space-y-3.5">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="flex gap-4 rounded-2xl border border-slate-200/80 bg-white p-4"
            >
              <div className="h-24 w-24 shrink-0 rounded-xl bg-slate-200" />
              <div className="flex flex-1 flex-col justify-between py-1">
                <div>
                  <div className="h-4 w-3/4 rounded bg-slate-200" />
                  <div className="mt-2 h-3 w-full rounded bg-slate-200" />
                </div>
                <div className="flex items-center justify-between">
                  <div className="h-5 w-20 rounded bg-slate-200" />
                  <div className="h-7 w-16 rounded-xl bg-slate-200" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}

function MiniSiteLojaConteudo() {
  const params = useParams();
  const slug = typeof params.slug === "string" ? params.slug : "";

  const [loja, setLoja] = useState<Loja | null>(null);
  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [contaDesativada, setContaDesativada] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [naoEncontrada, setNaoEncontrada] = useState(false);

  // Tema claro/escuro (lembra no localStorage por loja)
  const [temaEscuro, setTemaEscuro] = useState(false);

  // Feedbacks rápidos (toast)
  const [avisoCopiado, setAvisoCopiado] = useState<string | null>(null);

  // Busca e filtros
  const [busca, setBusca] = useState("");
  const [categoriaAtiva, setCategoriaAtiva] = useState("Todas");

  // Modal de detalhes
  const [produtoAberto, setProdutoAberto] = useState<Produto | null>(null);
  const [fotoModalIdx, setFotoModalIdx] = useState(0);

  // Sacola sem login
  const [sacola, setSacola] = useState<Produto[]>([]);
  const [sacolaAberta, setSacolaAberta] = useState(false);

  useEffect(() => {
    if (!slug) return;
    carregarMiniSite(slug);
  }, [slug]);

  function mostrarAviso(texto: string) {
    setAvisoCopiado(texto);
    setTimeout(() => setAvisoCopiado(null), 2200);
  }

  function alternarTema() {
    setTemaEscuro((prev) => {
      const novo = !prev;
      if (slug) {
        try {
          localStorage.setItem(`gcr_tema_${slug}`, novo ? "escuro" : "claro");
        } catch {
          // ignora erro de storage
        }
      }
      return novo;
    });
  }

  async function compartilharVitrine() {
    const url = window.location.href;
    const titulo = loja?.nome || "Vitrine Digital";

    if (navigator.share) {
      try {
        await navigator.share({ title: titulo, url });
        return;
      } catch {
        // usuário cancelou ou não suportado
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      mostrarAviso("Link da vitrine copiado!");
    } catch {
      mostrarAviso("Não foi possível copiar o link.");
    }
  }

  async function copiarEndereco(endereco: string) {
    try {
      await navigator.clipboard.writeText(endereco);
      mostrarAviso("Endereço copiado!");
    } catch {
      mostrarAviso("Não foi possível copiar.");
    }
  }

  async function carregarMiniSite(slugLoja: string) {
    setCarregando(true);
    setNaoEncontrada(false);
    setContaDesativada(false);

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

    if (dadosLoja.user_id) {
      const { data: dadosPerfil } = await supabase
        .from("perfis")
        .select("ativo")
        .eq("id", dadosLoja.user_id)
        .maybeSingle();

      if (dadosPerfil && !dadosPerfil.ativo) {
        setContaDesativada(true);
        setCarregando(false);
        return;
      }
    }

    setLoja(dadosLoja);

    // Lê preferência salva no localStorage ou usa o padrão definido pelo lojista
    let temaSalvo: string | null = null;
    try {
      temaSalvo = localStorage.getItem(`gcr_tema_${slugLoja}`);
    } catch {
      temaSalvo = null;
    }

    if (temaSalvo === "escuro" || temaSalvo === "claro") {
      setTemaEscuro(temaSalvo === "escuro");
    } else {
      setTemaEscuro(dadosLoja.tema_padrao === "escuro");
    }

    if (dadosLoja.permite_produtos) {
      const { data: dadosProdutos } = await supabase
        .from("produtos")
        .select("*")
        .eq("loja_id", dadosLoja.id)
        .order("destaque", { ascending: false, nullsFirst: false })
        .order("id", { ascending: false });

      setProdutos(dadosProdutos || []);
    } else {
      setProdutos([]);
    }

    setCarregando(false);
  }

  function abrirDetalhesProduto(produto: Produto) {
    setProdutoAberto(produto);
    setFotoModalIdx(0);
  }

  function toggleSacola(produto: Produto) {
    setSacola((prev) => {
      const jaEsta = prev.some((item) => item.id === produto.id);
      if (jaEsta) {
        return prev.filter((item) => item.id !== produto.id);
      }
      return [...prev, produto];
    });
  }

  if (carregando) {
    return <SkeletonVitrine />;
  }

  if (contaDesativada) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-slate-50 p-6 text-center">
        <div className="max-w-sm rounded-2xl border border-slate-200/80 bg-white p-8 shadow-sm">
          <h1 className="text-xl font-bold text-slate-900">
            Página temporariamente indisponível
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Esta vitrine está pausada no momento. Tente novamente mais tarde.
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
  const corEscura = escurecerHex(cor, 0.28);
  const corSuaveBg = hexParaRgba(cor, temaEscuro ? 0.12 : 0.045);
  const corBadgeBg = hexParaRgba(cor, temaEscuro ? 0.22 : 0.1);
  const corBadgeBorda = hexParaRgba(cor, temaEscuro ? 0.35 : 0.22);

  const whatsappLimpo = limparNumeroWhatsapp(loja.whatsapp);
  const rotuloPrincipal = loja.whatsapp_rotulo?.trim() || "WhatsApp";
  const mensagemPrincipal =
    loja.whatsapp_mensagem?.trim() ||
    `Olá! Vim pela sua vitrine (${loja.nome}) e gostaria de mais informações.`;
  const linkWhatsappGeral = `https://wa.me/${whatsappLimpo}?text=${encodeURIComponent(
    mensagemPrincipal,
  )}`;

  const extras = Array.isArray(loja.whatsapps_extras)
    ? loja.whatsapps_extras.filter((w) => w.numero && w.numero.trim() !== "")
    : [];

  const linksExtras =
    loja.permite_links_extras && Array.isArray(loja.links_extras)
      ? loja.links_extras.filter((l) => l.url && l.url.trim() !== "")
      : [];

  const linkGoogleMaps = loja.endereco
    ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
        loja.endereco,
      )}`
    : null;

  const categoriasUnicas = loja.permite_filtros
    ? Array.from(
        new Set(
          produtos
            .map((p) => p.categoria?.trim())
            .filter((c): c is string => Boolean(c)),
        ),
      )
    : [];

  const produtosFiltrados = loja.permite_filtros
    ? produtos.filter((p) => {
        const bateBusca =
          busca.trim() === "" ||
          p.nome.toLowerCase().includes(busca.toLowerCase()) ||
          (p.descricao || "").toLowerCase().includes(busca.toLowerCase());
        const bateCategoria =
          categoriaAtiva === "Todas" ||
          (p.categoria || "").trim() === categoriaAtiva;
        return bateBusca && bateCategoria;
      })
    : produtos;

  const usaSacola = Boolean(loja.permite_sacola);
  const totalSacola = sacola.reduce((acc, item) => acc + Number(item.preco), 0);

  const mensagemSacola = `Olá! Selecionei os seguintes itens na vitrine (${loja.nome}) e gostaria de verificar a disponibilidade:\n\n${sacola
    .map(
      (item, idx) =>
        `${idx + 1}. ${item.nome} - ${formatarPreco(Number(item.preco))}${
          item.tamanhos ? ` (Tam: ${item.tamanhos})` : ""
        }`,
    )
    .join("\n")}\n\nTotal estimado: ${formatarPreco(totalSacola)}`;

  const linkWhatsappSacola = `https://wa.me/${whatsappLimpo}?text=${encodeURIComponent(
    mensagemSacola,
  )}`;

  const fotosModal = produtoAberto ? obterFotosProduto(produtoAberto) : [];
  const modalDisponivel = produtoAberto
    ? (produtoAberto.disponivel ?? true)
    : false;

  // Classes dinâmicas de tema (cinza grafite neutro no modo escuro)
  const cardCls = temaEscuro
    ? "border-neutral-800 bg-neutral-900 text-neutral-100"
    : "border-slate-200/80 bg-white text-slate-900";
  const botaoLinkCls = temaEscuro
    ? "border-neutral-800 bg-neutral-900 text-neutral-100 hover:border-neutral-700 hover:bg-neutral-800"
    : "border-slate-200/80 bg-white text-slate-800 hover:border-slate-300";
  const textoSecundarioCls = temaEscuro ? "text-neutral-400" : "text-slate-500";
  const textoCorpoCls = temaEscuro ? "text-neutral-300" : "text-slate-600";

  return (
    <main
      className={`min-h-screen px-4 pb-24 pt-10 transition-colors duration-200 ${
        temaEscuro
          ? "bg-neutral-950 text-neutral-100"
          : "bg-slate-50 text-slate-900"
      }`}
      style={{
        backgroundImage: temaEscuro
          ? `radial-gradient(circle at top, ${hexParaRgba(cor, 0.14)}, transparent 55%)`
          : `linear-gradient(180deg, ${corSuaveBg} 0%, rgba(248,250,252,1) 420px)`,
      }}
    >
      {/* Toast discreto de feedback */}
      {avisoCopiado && (
        <div className="fixed inset-x-0 top-5 z-50 flex justify-center px-4">
          <div className="rounded-full bg-neutral-900 px-4 py-2 text-xs font-semibold text-white shadow-lg">
            ✓ {avisoCopiado}
          </div>
        </div>
      )}

      <div className="mx-auto max-w-md">
        {/* Cabeçalho */}
        <header
          className={`relative overflow-hidden rounded-3xl border shadow-xs transition-colors duration-200 ${cardCls}`}
        >
          {/* Botões discretos no canto: Compartilhar + Tema */}
          <div className="absolute right-3 top-3 z-10 flex items-center gap-1.5">
            <button
              type="button"
              onClick={compartilharVitrine}
              aria-label="Compartilhar vitrine"
              title="Compartilhar vitrine"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-slate-800 shadow-sm backdrop-blur-xs transition-all duration-150 hover:bg-white active:scale-90"
            >
              <IconeCompartilhar className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={alternarTema}
              aria-label={temaEscuro ? "Ativar modo claro" : "Ativar modo escuro"}
              title={temaEscuro ? "Modo claro" : "Modo escuro"}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-xs font-bold text-slate-800 shadow-sm backdrop-blur-xs transition-all duration-150 hover:bg-white active:scale-90"
            >
              {temaEscuro ? "☀️" : "🌙"}
            </button>
          </div>

          <div
            className="h-24 w-full"
            style={{
              background: `linear-gradient(135deg, ${cor} 0%, ${corEscura} 100%)`,
            }}
          />

          <div className="flex flex-col items-center px-6 pb-6 text-center">
            {loja.logo_url ? (
              <img
                src={loja.logo_url}
                alt={loja.nome}
                className={`-mt-12 h-24 w-24 rounded-full border-4 object-cover shadow-md ${
                  temaEscuro ? "border-neutral-900" : "border-white"
                }`}
              />
            ) : (
              <div
                className={`-mt-12 flex h-24 w-24 items-center justify-center rounded-full border-4 text-3xl font-bold text-white shadow-md ${
                  temaEscuro ? "border-neutral-900" : "border-white"
                }`}
                style={{
                  background: `linear-gradient(135deg, ${cor} 0%, ${corEscura} 100%)`,
                }}
              >
                {loja.nome.charAt(0).toUpperCase()}
              </div>
            )}

            <h1 className="mt-4 text-2xl font-bold tracking-tight">
              {loja.nome}
            </h1>

            {loja.descricao && (
              <p className={`mt-2 text-sm leading-relaxed ${textoCorpoCls}`}>
                {loja.descricao}
              </p>
            )}

            {loja.diferenciais && (
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {loja.diferenciais
                  .split(",")
                  .map((item) => item.trim())
                  .filter(Boolean)
                  .map((item) => (
                    <span
                      key={item}
                      className="rounded-full border px-3 py-1 text-[11px] font-semibold"
                      style={{
                        backgroundColor: corBadgeBg,
                        borderColor: corBadgeBorda,
                        color: temaEscuro ? "#f5f5f5" : cor,
                      }}
                    >
                      ✓ {item}
                    </span>
                  ))}
              </div>
            )}

            {loja.horario_funcionamento && (
              <p
                className={`mt-3 inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${
                  temaEscuro
                    ? "bg-neutral-800 text-neutral-300"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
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
            className={`flex w-full items-center justify-center gap-2.5 rounded-2xl border px-5 py-4 text-sm font-bold shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:shadow-sm active:scale-[0.98] ${botaoLinkCls}`}
          >
            <IconeWhatsapp className="h-4 w-4 shrink-0" />
            <span>{rotuloPrincipal}</span>
          </a>

          {extras.map((extra, idx) => {
            const numeroLimpo = limparNumeroWhatsapp(extra.numero);
            const rotulo = extra.rotulo?.trim() || "WhatsApp";
            const mensagemExtra =
              extra.mensagem?.trim() ||
              `Olá! Vim pela vitrine (${loja.nome}) e gostaria de falar com ${rotulo}.`;
            const linkExtra = `https://wa.me/${numeroLimpo}?text=${encodeURIComponent(
              mensagemExtra,
            )}`;

            return (
              <a
                key={idx}
                href={linkExtra}
                target="_blank"
                rel="noopener noreferrer"
                className={`flex w-full items-center justify-center gap-2.5 rounded-2xl border px-5 py-4 text-sm font-bold shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:shadow-sm active:scale-[0.98] ${botaoLinkCls}`}
              >
                <IconeWhatsapp className="h-4 w-4 shrink-0" />
                <span>{rotulo}</span>
              </a>
            );
          })}

          {linksExtras.map((link, idx) => (
            <a
              key={`link-${idx}`}
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-center gap-2.5 rounded-2xl px-5 py-4 text-sm font-bold text-white shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:opacity-90 active:scale-[0.98]"
              style={{
                background: `linear-gradient(135deg, ${cor} 0%, ${corEscura} 100%)`,
              }}
            >
              <span>{link.rotulo}</span>
              <IconeLinkExterno className="h-4 w-4 shrink-0" />
            </a>
          ))}

          {loja.instagram && (
            <a
              href={formatarUrlInstagram(loja.instagram)}
              target="_blank"
              rel="noopener noreferrer"
              className={`flex w-full items-center justify-center gap-2.5 rounded-2xl border px-5 py-4 text-sm font-bold shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:shadow-sm active:scale-[0.98] ${botaoLinkCls}`}
            >
              <IconeInstagram className="h-4 w-4 shrink-0" />
              <span>Instagram ({loja.instagram})</span>
            </a>
          )}

          {linkGoogleMaps && (
            <a
              href={linkGoogleMaps}
              target="_blank"
              rel="noopener noreferrer"
              className={`flex w-full items-center justify-center gap-2.5 rounded-2xl border px-5 py-4 text-sm font-bold shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:shadow-sm active:scale-[0.98] ${botaoLinkCls}`}
            >
              <IconeMapa className="h-4 w-4 shrink-0" />
              <span>Google Maps</span>
            </a>
          )}
        </section>

        {/* Catálogo */}
        {loja.permite_produtos && produtos.length > 0 && (
          <section className="mt-8">
            <h2
              className={`mb-4 text-center text-sm font-bold uppercase tracking-wider ${textoSecundarioCls}`}
            >
              Catálogo
            </h2>

            {loja.permite_filtros && (
              <>
                <input
                  type="text"
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  placeholder="Buscar no catálogo..."
                  className={`w-full rounded-2xl border px-4 py-3 text-sm shadow-xs transition focus:outline-none ${
                    temaEscuro
                      ? "border-neutral-800 bg-neutral-900 text-neutral-100 placeholder:text-neutral-500 focus:border-neutral-600"
                      : "border-slate-200/80 bg-white text-slate-900 focus:border-slate-400"
                  }`}
                />

                {categoriasUnicas.length > 0 && (
                  <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
                    {["Todas", ...categoriasUnicas].map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCategoriaAtiva(cat)}
                        className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-150 active:scale-95 ${
                          categoriaAtiva === cat
                            ? "text-white shadow-xs"
                            : temaEscuro
                              ? "border border-neutral-800 bg-neutral-900 text-neutral-300 hover:bg-neutral-800"
                              : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                        }`}
                        style={
                          categoriaAtiva === cat
                            ? { backgroundColor: cor }
                            : undefined
                        }
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}

            <div className="mt-4 flex flex-col gap-3.5">
              {produtosFiltrados.length === 0 ? (
                <p className={`py-8 text-center text-xs ${textoSecundarioCls}`}>
                  Nenhum item encontrado com esse filtro.
                </p>
              ) : (
                produtosFiltrados.map((produto) => {
                  const disponivel = produto.disponivel ?? true;
                  const todasFotos = obterFotosProduto(produto);
                  const naSacola = sacola.some(
                    (item) => item.id === produto.id,
                  );

                  const linkWhatsappProduto = `https://wa.me/${whatsappLimpo}?text=${encodeURIComponent(
                    obterMensagemProduto(produto),
                  )}`;

                  return (
                    <article
                      key={produto.id}
                      onClick={() => abrirDetalhesProduto(produto)}
                      className={`flex cursor-pointer gap-4 rounded-2xl border p-4 shadow-xs transition-all duration-150 active:scale-[0.99] ${
                        disponivel
                          ? temaEscuro
                            ? "border-neutral-800 bg-neutral-900 hover:border-neutral-700"
                            : "border-slate-200/80 bg-white hover:border-slate-300"
                          : temaEscuro
                            ? "border-neutral-800 bg-neutral-900/50 opacity-70"
                            : "border-slate-200 bg-slate-100/70 opacity-75"
                      }`}
                    >
                      {todasFotos.length > 0 ? (
                        <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl">
                          <img
                            src={todasFotos[0]}
                            alt={produto.nome}
                            className={`h-full w-full object-cover ${
                              !disponivel ? "grayscale" : ""
                            }`}
                          />
                          {todasFotos.length > 1 && (
                            <span className="absolute bottom-1 right-1 rounded-md bg-neutral-900/75 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                              +{todasFotos.length - 1}
                            </span>
                          )}
                        </div>
                      ) : (
                        <div
                          className={`flex h-24 w-24 shrink-0 items-center justify-center rounded-xl text-[11px] font-medium ${
                            temaEscuro
                              ? "bg-neutral-800 text-neutral-500"
                              : "bg-slate-100 text-slate-400"
                          }`}
                        >
                          Sem foto
                        </div>
                      )}

                      <div className="flex flex-1 flex-col justify-between">
                        <div>
                          {(produto.destaque || produto.categoria) && (
                            <div className="mb-1 flex flex-wrap items-center gap-1.5">
                              {produto.destaque && (
                                <span
                                  className="inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide"
                                  style={{
                                    backgroundColor: corBadgeBg,
                                    borderColor: corBadgeBorda,
                                    color: temaEscuro ? "#fafafa" : cor,
                                  }}
                                >
                                  Destaque
                                </span>
                              )}
                              {produto.categoria && (
                                <span
                                  className={`inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-medium ${
                                    temaEscuro
                                      ? "bg-neutral-800 text-neutral-400"
                                      : "bg-slate-100 text-slate-500"
                                  }`}
                                >
                                  {produto.categoria}
                                </span>
                              )}
                            </div>
                          )}

                          <h3 className="text-sm font-bold">{produto.nome}</h3>
                          {loja.permite_tamanhos && produto.tamanhos && (
                            <p
                              className={`mt-0.5 text-[11px] font-medium ${textoSecundarioCls}`}
                            >
                              Tam: {produto.tamanhos}
                            </p>
                          )}
                          {produto.descricao && (
                            <p
                              className={`mt-1 line-clamp-2 text-xs ${textoSecundarioCls}`}
                            >
                              {produto.descricao}
                            </p>
                          )}

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              abrirDetalhesProduto(produto);
                            }}
                            className="mt-1.5 w-fit text-[11px] font-semibold hover:underline"
                            style={{ color: temaEscuro ? "#e5e5e5" : cor }}
                          >
                            Ver mais detalhes
                          </button>
                        </div>

                        <div className="mt-2 flex items-end justify-between gap-2">
                          <div>
                            <span
                              className={`block text-sm font-bold ${
                                !disponivel ? "text-neutral-400 line-through" : ""
                              }`}
                              style={
                                disponivel
                                  ? { color: temaEscuro ? "#fafafa" : cor }
                                  : undefined
                              }
                            >
                              {formatarPreco(Number(produto.preco))}
                            </span>
                            {disponivel && produto.preco_parcelado && (
                              <span
                                className={`block text-[11px] font-medium ${textoSecundarioCls}`}
                              >
                                ou {produto.preco_parcelado}
                              </span>
                            )}
                          </div>

                          {!disponivel ? (
                            <span
                              className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                                temaEscuro
                                  ? "bg-neutral-800 text-neutral-400"
                                  : "bg-slate-200 text-slate-600"
                              }`}
                            >
                              Indisponível
                            </span>
                          ) : (
                            <div className="flex items-center gap-1.5">
                              {usaSacola && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleSacola(produto);
                                  }}
                                  className={`rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-all duration-150 active:scale-95 ${
                                    naSacola
                                      ? temaEscuro
                                        ? "border-neutral-600 bg-neutral-800 text-white"
                                        : "border-slate-300 bg-slate-100 text-slate-800"
                                      : temaEscuro
                                        ? "border-neutral-700 bg-neutral-900 text-neutral-200 hover:bg-neutral-800"
                                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                                  }`}
                                >
                                  {naSacola ? "Na sacola ✓" : "+ Sacola"}
                                </button>
                              )}
                              <a
                                href={linkWhatsappProduto}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="rounded-xl px-3 py-1.5 text-xs font-semibold text-white transition-all duration-150 hover:opacity-90 active:scale-95"
                                style={{ backgroundColor: cor }}
                              >
                                Pedir
                              </a>
                            </div>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </section>
        )}

        {/* Rodapé */}
        <footer className="mt-10 text-center text-xs text-neutral-400">
          {loja.endereco && (
            <button
              type="button"
              onClick={() => copiarEndereco(loja.endereco!)}
              title="Toque para copiar o endereço"
              className="mb-1.5 inline-flex items-center gap-1 hover:underline active:scale-95"
            >
              <span>{loja.endereco}</span>
            </button>
          )}
          <p className="font-medium text-neutral-500">{TEXTO_RODAPE}</p>
        </footer>
      </div>

      {/* Botão flutuante da Sacola */}
      {usaSacola && sacola.length > 0 && (
        <div className="fixed inset-x-0 bottom-4 z-40 flex justify-center px-4">
          <button
            type="button"
            onClick={() => setSacolaAberta(true)}
            className="flex w-full max-w-md items-center justify-between rounded-2xl px-5 py-4 text-sm font-bold text-white shadow-lg transition-all duration-150 hover:opacity-95 active:scale-[0.98]"
            style={{
              background: `linear-gradient(135deg, ${cor} 0%, ${corEscura} 100%)`,
            }}
          >
            <span>Ver sacola ({sacola.length})</span>
            <span>{formatarPreco(totalSacola)}</span>
          </button>
        </div>
      )}

      {/* Modal da Sacola */}
      {sacolaAberta && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={() => setSacolaAberta(false)}
        >
          <div
            className={`max-h-[85vh] w-full max-w-md overflow-y-auto rounded-t-3xl p-6 shadow-xl sm:rounded-3xl ${
              temaEscuro
                ? "bg-neutral-900 text-neutral-100"
                : "bg-white text-slate-900"
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className={`flex items-center justify-between border-b pb-4 ${
                temaEscuro ? "border-neutral-800" : "border-slate-100"
              }`}
            >
              <h3 className="text-lg font-bold">
                Sua sacola ({sacola.length})
              </h3>
              <button
                type="button"
                onClick={() => setSacolaAberta(false)}
                className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold transition active:scale-90 ${
                  temaEscuro
                    ? "bg-neutral-800 text-neutral-200"
                    : "bg-slate-100 text-slate-700"
                }`}
              >
                ✕
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {sacola.map((item) => (
                <div
                  key={item.id}
                  className={`flex items-center justify-between gap-3 rounded-xl border p-3 ${
                    temaEscuro
                      ? "border-neutral-800 bg-neutral-950"
                      : "border-slate-100 bg-slate-50"
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">
                      {item.nome}
                    </p>
                    <p className={`text-xs ${textoSecundarioCls}`}>
                      {formatarPreco(Number(item.preco))}
                      {item.tamanhos ? ` · Tam: ${item.tamanhos}` : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleSacola(item)}
                    className="text-xs font-semibold text-red-500 hover:underline"
                  >
                    Remover
                  </button>
                </div>
              ))}
            </div>

            <div
              className={`mt-5 flex items-center justify-between border-t pt-4 ${
                temaEscuro ? "border-neutral-800" : "border-slate-100"
              }`}
            >
              <span className={`text-sm font-medium ${textoSecundarioCls}`}>
                Total estimado
              </span>
              <span className="text-lg font-bold">
                {formatarPreco(totalSacola)}
              </span>
            </div>

            <a
              href={linkWhatsappSacola}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 flex w-full items-center justify-center rounded-2xl px-5 py-3.5 text-sm font-semibold text-white transition-all duration-150 hover:opacity-90 active:scale-[0.98]"
              style={{ backgroundColor: cor }}
            >
              Consultar disponibilidade no WhatsApp
            </a>
          </div>
        </div>
      )}

      {/* Modal de Detalhes do Produto */}
      {produtoAberto && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={() => setProdutoAberto(null)}
        >
          <div
            className={`max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-3xl shadow-xl sm:rounded-3xl ${
              temaEscuro
                ? "bg-neutral-900 text-neutral-100"
                : "bg-white text-slate-900"
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className={`relative ${
                temaEscuro ? "bg-neutral-800" : "bg-slate-100"
              }`}
            >
              <button
                type="button"
                onClick={() => setProdutoAberto(null)}
                className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-sm font-bold text-slate-800 shadow-sm transition hover:bg-white active:scale-90"
              >
                ✕
              </button>

              {fotosModal.length > 0 ? (
                <div className="relative aspect-square w-full overflow-hidden">
                  <img
                    src={fotosModal[fotoModalIdx]}
                    alt={`${produtoAberto.nome} - foto ${fotoModalIdx + 1}`}
                    className={`h-full w-full object-cover ${
                      !modalDisponivel ? "grayscale" : ""
                    }`}
                  />

                  {fotosModal.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          setFotoModalIdx((prev) =>
                            prev === 0 ? fotosModal.length - 1 : prev - 1,
                          )
                        }
                        className="absolute left-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-sm font-bold text-slate-800 shadow-sm hover:bg-white active:scale-90"
                      >
                        ‹
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setFotoModalIdx((prev) =>
                            prev === fotosModal.length - 1 ? 0 : prev + 1,
                          )
                        }
                        className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-sm font-bold text-slate-800 shadow-sm hover:bg-white active:scale-90"
                      >
                        ›
                      </button>
                    </>
                  )}
                </div>
              ) : (
                <div className="flex h-56 w-full items-center justify-center text-xs font-medium text-neutral-400">
                  Sem foto disponível
                </div>
              )}

              {fotosModal.length > 1 && (
                <div
                  className={`flex gap-2 overflow-x-auto px-4 pt-3 ${
                    temaEscuro ? "bg-neutral-900" : "bg-white"
                  }`}
                >
                  {fotosModal.map((url, idx) => (
                    <button
                      key={url}
                      type="button"
                      onClick={() => setFotoModalIdx(idx)}
                      className={`h-14 w-14 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                        idx === fotoModalIdx
                          ? temaEscuro
                            ? "border-white"
                            : "border-slate-900"
                          : "border-transparent opacity-60 hover:opacity-100"
                      }`}
                    >
                      <img
                        src={url}
                        alt={`Miniatura ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  {(produtoAberto.destaque || produtoAberto.categoria) && (
                    <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                      {produtoAberto.destaque && (
                        <span
                          className="inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide"
                          style={{
                            backgroundColor: corBadgeBg,
                            borderColor: corBadgeBorda,
                            color: temaEscuro ? "#fafafa" : cor,
                          }}
                        >
                          Destaque
                        </span>
                      )}
                      {produtoAberto.categoria && (
                        <span
                          className={`inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-medium ${
                            temaEscuro
                              ? "bg-neutral-800 text-neutral-400"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {produtoAberto.categoria}
                        </span>
                      )}
                    </div>
                  )}
                  <h3 className="text-lg font-bold">{produtoAberto.nome}</h3>
                  {loja.permite_tamanhos && produtoAberto.tamanhos && (
                    <p
                      className={`mt-0.5 text-xs font-medium ${textoSecundarioCls}`}
                    >
                      Tamanhos: {produtoAberto.tamanhos}
                    </p>
                  )}
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                    modalDisponivel
                      ? temaEscuro
                        ? "bg-emerald-950 text-emerald-400"
                        : "bg-emerald-50 text-emerald-700"
                      : temaEscuro
                        ? "bg-neutral-800 text-neutral-400"
                        : "bg-slate-200 text-slate-600"
                  }`}
                >
                  {modalDisponivel ? "Disponível" : "Indisponível"}
                </span>
              </div>

              <p
                className={`mt-2 text-2xl font-bold ${
                  !modalDisponivel ? "text-neutral-400 line-through" : ""
                }`}
                style={
                  modalDisponivel
                    ? { color: temaEscuro ? "#fafafa" : cor }
                    : undefined
                }
              >
                {formatarPreco(Number(produtoAberto.preco))}
              </p>

              {modalDisponivel && produtoAberto.preco_parcelado && (
                <p
                  className={`mt-0.5 text-xs font-medium ${textoSecundarioCls}`}
                >
                  ou {produtoAberto.preco_parcelado}
                </p>
              )}

              {produtoAberto.descricao && (
                <div
                  className={`mt-4 rounded-2xl border p-4 ${
                    temaEscuro
                      ? "border-neutral-800 bg-neutral-950"
                      : "border-slate-100 bg-slate-50"
                  }`}
                >
                  <p className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                    Detalhes / Informações
                  </p>
                  <p
                    className={`mt-2 whitespace-pre-line text-sm leading-relaxed ${textoCorpoCls}`}
                  >
                    {produtoAberto.descricao}
                  </p>
                </div>
              )}

              <div className="mt-6">
                {!modalDisponivel ? (
                  <div
                    className={`flex w-full items-center justify-center rounded-2xl px-5 py-3.5 text-sm font-semibold ${
                      temaEscuro
                        ? "bg-neutral-800 text-neutral-400"
                        : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    Produto indisponível no momento
                  </div>
                ) : (
                  <div className="flex flex-col gap-2.5">
                    <a
                      href={`https://wa.me/${whatsappLimpo}?text=${encodeURIComponent(
                        obterMensagemProduto(produtoAberto),
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex w-full items-center justify-center rounded-2xl px-5 py-3.5 text-sm font-semibold text-white transition-all duration-150 hover:opacity-90 active:scale-[0.98]"
                      style={{ backgroundColor: cor }}
                    >
                      Pedir / Consultar no WhatsApp
                    </a>

                    {loja.permite_troca && (
                      <a
                        href={`https://wa.me/${whatsappLimpo}?text=${encodeURIComponent(
                          `Olá! Tenho interesse no "${produtoAberto.nome}" e gostaria de avaliar meu aparelho na troca.`,
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`flex w-full items-center justify-center rounded-2xl border px-5 py-3 text-sm font-semibold transition-all duration-150 active:scale-[0.98] ${
                          temaEscuro
                            ? "border-neutral-700 bg-neutral-800 text-neutral-200 hover:bg-neutral-700"
                            : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        Tenho um usado para dar na troca
                      </a>
                    )}

                    {usaSacola && (
                      <button
                        type="button"
                        onClick={() => {
                          toggleSacola(produtoAberto);
                          setProdutoAberto(null);
                        }}
                        className={`flex w-full items-center justify-center rounded-2xl border px-5 py-3 text-sm font-semibold transition-all duration-150 active:scale-[0.98] ${
                          temaEscuro
                            ? "border-neutral-700 bg-neutral-900 text-neutral-100 hover:bg-neutral-800"
                            : "border-slate-200 bg-white text-slate-800 hover:bg-slate-50"
                        }`}
                      >
                        {sacola.some((i) => i.id === produtoAberto.id)
                          ? "Remover da sacola"
                          : "+ Adicionar à sacola"}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default function MiniSiteLoja() {
  return (
    <Suspense fallback={<SkeletonVitrine />}>
      <MiniSiteLojaConteudo />
    </Suspense>
  );
}