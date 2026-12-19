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

function MiniSiteLojaConteudo() {
  const params = useParams();
  const slug = typeof params.slug === "string" ? params.slug : "";

  const [loja, setLoja] = useState<Loja | null>(null);
  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [contaDesativada, setContaDesativada] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [naoEncontrada, setNaoEncontrada] = useState(false);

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

  const linkAppleMaps = loja.endereco
    ? `https://maps.apple.com/?daddr=${encodeURIComponent(loja.endereco)}`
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

  return (
    <main className="min-h-screen bg-slate-50 px-4 pb-24 pt-10 text-slate-900">
      <div className="mx-auto max-w-md">
        {/* Cabeçalho */}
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

            {loja.diferenciais && (
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {loja.diferenciais
                  .split(",")
                  .map((item) => item.trim())
                  .filter(Boolean)
                  .map((item) => (
                    <span
                      key={item}
                      className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-semibold text-slate-700"
                    >
                      ✓ {item}
                    </span>
                  ))}
              </div>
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
                className="flex w-full items-center justify-center rounded-2xl border border-slate-200/80 bg-white px-5 py-4 text-sm font-semibold text-slate-800 shadow-xs transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-sm"
              >
                {rotulo}
              </a>
            );
          })}

          {linksExtras.map((link, idx) => (
            <a
              key={`link-${idx}`}
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-center rounded-2xl px-5 py-4 text-sm font-semibold text-white shadow-xs transition hover:-translate-y-0.5 hover:opacity-90"
              style={{ backgroundColor: cor }}
            >
              {link.rotulo} ↗
            </a>
          ))}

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

        {/* Catálogo */}
        {loja.permite_produtos && produtos.length > 0 && (
          <section className="mt-8">
            <h2 className="mb-4 text-center text-sm font-bold uppercase tracking-wider text-slate-500">
              Catálogo
            </h2>

            {loja.permite_filtros && (
              <>
                <input
                  type="text"
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  placeholder="Buscar no catálogo..."
                  className="w-full rounded-2xl border border-slate-200/80 bg-white px-4 py-3 text-sm text-slate-900 shadow-xs focus:border-slate-400 focus:outline-none"
                />

                {categoriasUnicas.length > 0 && (
                  <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
                    {["Todas", ...categoriasUnicas].map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCategoriaAtiva(cat)}
                        className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                          categoriaAtiva === cat
                            ? "text-white shadow-xs"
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
                <p className="py-8 text-center text-xs text-slate-500">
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
                      className={`flex cursor-pointer gap-4 rounded-2xl border p-4 shadow-xs transition ${
                        disponivel
                          ? "border-slate-200/80 bg-white hover:border-slate-300"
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
                            <span className="absolute bottom-1 right-1 rounded-md bg-slate-900/75 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                              +{todasFotos.length - 1}
                            </span>
                          )}
                        </div>
                      ) : (
                        <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-[11px] font-medium text-slate-400">
                          Sem foto
                        </div>
                      )}

                      <div className="flex flex-1 flex-col justify-between">
                        <div>
                          <h3 className="text-sm font-bold text-slate-900">
                            {produto.destaque ? "★ " : ""}
                            {produto.nome}
                          </h3>
                          {loja.permite_tamanhos && produto.tamanhos && (
                            <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                              Tam: {produto.tamanhos}
                            </p>
                          )}
                          {produto.descricao && (
                            <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                              {produto.descricao}
                            </p>
                          )}

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              abrirDetalhesProduto(produto);
                            }}
                            className="mt-1.5 w-fit text-[11px] font-semibold text-indigo-600 hover:underline"
                          >
                            Ver mais detalhes
                          </button>
                        </div>

                        <div className="mt-2 flex items-end justify-between gap-2">
                          <div>
                            <span
                              className={`block text-sm font-bold ${
                                !disponivel ? "text-slate-400 line-through" : ""
                              }`}
                              style={disponivel ? { color: cor } : undefined}
                            >
                              {formatarPreco(Number(produto.preco))}
                            </span>
                            {disponivel && produto.preco_parcelado && (
                              <span className="block text-[11px] font-medium text-slate-500">
                                ou {produto.preco_parcelado}
                              </span>
                            )}
                          </div>

                          {!disponivel ? (
                            <span className="rounded-xl bg-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600">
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
                                  className={`rounded-xl px-2.5 py-1.5 text-xs font-semibold transition ${
                                    naSacola
                                      ? "border border-slate-300 bg-slate-100 text-slate-800"
                                      : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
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
                                className="rounded-xl px-3 py-1.5 text-xs font-semibold text-white transition hover:opacity-90"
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
        <footer className="mt-10 text-center text-xs text-slate-400">
          {loja.endereco && <p className="mb-1.5">{loja.endereco}</p>}
          <p className="font-medium text-slate-500">{TEXTO_RODAPE}</p>
        </footer>
      </div>

      {/* Botão flutuante da Sacola */}
      {usaSacola && sacola.length > 0 && (
        <div className="fixed inset-x-0 bottom-4 z-40 flex justify-center px-4">
          <button
            type="button"
            onClick={() => setSacolaAberta(true)}
            className="flex w-full max-w-md items-center justify-between rounded-2xl px-5 py-4 text-sm font-bold text-white shadow-lg transition hover:opacity-95"
            style={{ backgroundColor: cor }}
          >
            <span>Ver sacola ({sacola.length})</span>
            <span>{formatarPreco(totalSacola)}</span>
          </button>
        </div>
      )}

      {/* Modal da Sacola */}
      {sacolaAberta && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={() => setSacolaAberta(false)}
        >
          <div
            className="max-h-[85vh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-6 shadow-xl sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h3 className="text-lg font-bold text-slate-900">
                Sua sacola ({sacola.length})
              </h3>
              <button
                type="button"
                onClick={() => setSacolaAberta(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-700"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {sacola.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {item.nome}
                    </p>
                    <p className="text-xs text-slate-500">
                      {formatarPreco(Number(item.preco))}
                      {item.tamanhos ? ` · Tam: ${item.tamanhos}` : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleSacola(item)}
                    className="text-xs font-semibold text-red-600 hover:underline"
                  >
                    Remover
                  </button>
                </div>
              ))}
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
              <span className="text-sm font-medium text-slate-500">
                Total estimado
              </span>
              <span className="text-lg font-bold text-slate-900">
                {formatarPreco(totalSacola)}
              </span>
            </div>

            <a
              href={linkWhatsappSacola}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 flex w-full items-center justify-center rounded-2xl px-5 py-3.5 text-sm font-semibold text-white transition hover:opacity-90"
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
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={() => setProdutoAberto(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white shadow-xl sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative bg-slate-100">
              <button
                type="button"
                onClick={() => setProdutoAberto(null)}
                className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-sm font-bold text-slate-800 shadow-sm hover:bg-white"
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
                        className="absolute left-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-sm font-bold text-slate-800 shadow-sm hover:bg-white"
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
                        className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-sm font-bold text-slate-800 shadow-sm hover:bg-white"
                      >
                        ›
                      </button>
                    </>
                  )}
                </div>
              ) : (
                <div className="flex h-56 w-full items-center justify-center text-xs font-medium text-slate-400">
                  Sem foto disponível
                </div>
              )}

              {fotosModal.length > 1 && (
                <div className="flex gap-2 overflow-x-auto bg-white px-4 pt-3">
                  {fotosModal.map((url, idx) => (
                    <button
                      key={url}
                      type="button"
                      onClick={() => setFotoModalIdx(idx)}
                      className={`h-14 w-14 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                        idx === fotoModalIdx
                          ? "border-slate-900"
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
                  <h3 className="text-lg font-bold text-slate-900">
                    {produtoAberto.destaque ? "★ " : ""}
                    {produtoAberto.nome}
                  </h3>
                  {loja.permite_tamanhos && produtoAberto.tamanhos && (
                    <p className="mt-0.5 text-xs font-medium text-slate-500">
                      Tamanhos: {produtoAberto.tamanhos}
                    </p>
                  )}
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                    modalDisponivel
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-slate-200 text-slate-600"
                  }`}
                >
                  {modalDisponivel ? "Disponível" : "Indisponível"}
                </span>
              </div>

              <p
                className={`mt-2 text-2xl font-bold ${
                  !modalDisponivel ? "text-slate-400 line-through" : ""
                }`}
                style={modalDisponivel ? { color: cor } : undefined}
              >
                {formatarPreco(Number(produtoAberto.preco))}
              </p>

              {modalDisponivel && produtoAberto.preco_parcelado && (
                <p className="mt-0.5 text-xs font-medium text-slate-500">
                  ou {produtoAberto.preco_parcelado}
                </p>
              )}

              {produtoAberto.descricao && (
                <div className="mt-4 rounded-2xl border border-slate-100 bg-slate-50 p-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Detalhes / Informações
                  </p>
                  <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                    {produtoAberto.descricao}
                  </p>
                </div>
              )}

              <div className="mt-6">
                {!modalDisponivel ? (
                  <div className="flex w-full items-center justify-center rounded-2xl bg-slate-200 px-5 py-3.5 text-sm font-semibold text-slate-600">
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
                      className="flex w-full items-center justify-center rounded-2xl px-5 py-3.5 text-sm font-semibold text-white transition hover:opacity-90"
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
                        className="flex w-full items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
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
                        className="flex w-full items-center justify-center rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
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