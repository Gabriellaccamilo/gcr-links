"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { NOME_PLATAFORMA } from "@/lib/marca";

type Perfil = {
  id: string;
  nome: string | null;
  email: string | null;
  limite_lojas: number;
  permite_produtos: boolean;
  ativo: boolean;
};

type LojaAdmin = {
  id: number;
  user_id: string | null;
  nome: string;
  slug: string | null;
  whatsapp: string | null;
  tema_padrao?: "claro" | "escuro" | null;
  permite_produtos: boolean;
  permite_links_extras: boolean;
  permite_filtros: boolean;
  permite_sacola: boolean;
  permite_tamanhos: boolean;
};

const ADMIN_ID = "03d30a02-b870-4623-8a64-5c9b0528ddad";

const MODULOS: {
  key: keyof Pick<
    LojaAdmin,
    | "permite_produtos"
    | "permite_links_extras"
    | "permite_filtros"
    | "permite_sacola"
    | "permite_tamanhos"
  >;
  label: string;
}[] = [
  { key: "permite_produtos", label: "Catálogo" },
  { key: "permite_links_extras", label: "Links / PDFs" },
  { key: "permite_filtros", label: "Busca e Filtros" },
  { key: "permite_sacola", label: "Sacola WhatsApp" },
  { key: "permite_tamanhos", label: "Tamanhos" },
];

function limparNumeroWhatsapp(numero: string) {
  const apenasDigitos = numero.replace(/\D/g, "");
  if (apenasDigitos.length <= 11 && !apenasDigitos.startsWith("55")) {
    return `55${apenasDigitos}`;
  }
  return apenasDigitos;
}

export default function AdminPage() {
  const [verificando, setVerificando] = useState(true);
  const [perfis, setPerfis] = useState<Perfil[]>([]);
  const [lojas, setLojas] = useState<LojaAdmin[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [salvandoId, setSalvandoId] = useState<string | null>(null);

  useEffect(() => {
    verificarAdmin();
  }, []);

  async function verificarAdmin() {
    const { data } = await supabase.auth.getSession();
    const usuario = data?.session?.user;

    if (!usuario) {
      window.location.href = "/login";
      return;
    }

    if (usuario.id !== ADMIN_ID) {
      window.location.href = "/";
      return;
    }

    setVerificando(false);
    await carregarDados();
  }

  async function carregarDados() {
    setCarregando(true);
    setErro("");

    const [
      { data: dadosPerfis, error: erroPerfis },
      { data: dadosLojas, error: erroLojas },
    ] = await Promise.all([
      supabase.from("perfis").select("*").order("email", { ascending: true }),
      supabase
        .from("lojas")
        .select(
          "id, user_id, nome, slug, whatsapp, tema_padrao, permite_produtos, permite_links_extras, permite_filtros, permite_sacola, permite_tamanhos"
        )
        .order("id", { ascending: false }),
    ]);

    if (erroPerfis) setErro("Erro ao carregar perfis: " + erroPerfis.message);
    if (erroLojas) setErro("Erro ao carregar lojas: " + erroLojas.message);

    setPerfis(dadosPerfis || []);
    setLojas(dadosLojas || []);
    setCarregando(false);
  }

  async function atualizarPerfil(id: string, alteracoes: Partial<Perfil>) {
    setSalvandoId(`perfil-${id}`);
    setErro("");

    const { error } = await supabase
      .from("perfis")
      .update(alteracoes)
      .eq("id", id);

    if (error) {
      setErro("Erro ao atualizar cliente: " + error.message);
    } else {
      setPerfis((prev) =>
        prev.map((p) => (p.id === id ? { ...p, ...alteracoes } : p))
      );
    }

    setSalvandoId(null);
  }

  async function alternarModuloLoja(
    loja: LojaAdmin,
    campo: keyof Pick<
      LojaAdmin,
      | "permite_produtos"
      | "permite_links_extras"
      | "permite_filtros"
      | "permite_sacola"
      | "permite_tamanhos"
    >
  ) {
    setSalvandoId(`loja-${loja.id}`);
    setErro("");

    const novoValor = !loja[campo];

    const { error } = await supabase
      .from("lojas")
      .update({ [campo]: novoValor })
      .eq("id", loja.id);

    if (error) {
      setErro("Erro ao atualizar módulo da loja: " + error.message);
    } else {
      setLojas((prev) =>
        prev.map((l) => (l.id === loja.id ? { ...l, [campo]: novoValor } : l))
      );
    }

    setSalvandoId(null);
  }

  async function atualizarTemaLoja(
    loja: LojaAdmin,
    novoTema: "claro" | "escuro"
  ) {
    const temaAtual = loja.tema_padrao === "escuro" ? "escuro" : "claro";
    if (temaAtual === novoTema) return;

    setSalvandoId(`loja-${loja.id}`);
    setErro("");

    const { error } = await supabase
      .from("lojas")
      .update({ tema_padrao: novoTema })
      .eq("id", loja.id);

    if (error) {
      setErro("Erro ao atualizar tema da loja: " + error.message);
    } else {
      setLojas((prev) =>
        prev.map((l) =>
          l.id === loja.id ? { ...l, tema_padrao: novoTema } : l
        )
      );
    }

    setSalvandoId(null);
  }

  function obterDono(userId: string | null) {
    if (!userId) return null;
    return perfis.find((p) => p.id === userId) || null;
  }

  if (verificando) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-sm font-medium text-slate-500">
          Verificando acesso...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 p-5 text-slate-900 md:p-8 lg:p-10">
      <div className="mx-auto max-w-5xl">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              {NOME_PLATAFORMA} · Super Admin
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
              Contas e Módulos por Loja
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Veja quem é dono de cada vitrine, o contato, o tema padrão e quais
              módulos estão ativos.
            </p>
          </div>

          <a
            href="/"
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            ← Voltar ao painel
          </a>
        </header>

        {erro && (
          <div className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {erro}
          </div>
        )}

        {carregando ? (
          <p className="py-12 text-center text-sm text-slate-500">
            Carregando dados...
          </p>
        ) : (
          <div className="mt-8 space-y-10">
            {/* Seção 1: Módulos e Tema por Loja */}
            <section>
              <h2 className="text-base font-bold text-slate-900">
                Módulos por Vitrine ({lojas.length})
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Clique nos botões para ligar (escuro) ou desligar (claro) cada
                recurso naquela loja.
              </p>

              <div className="mt-4 space-y-3">
                {lojas.map((loja) => {
                  const dono = obterDono(loja.user_id);
                  const wppLink = loja.whatsapp
                    ? `https://wa.me/${limparNumeroWhatsapp(loja.whatsapp)}`
                    : null;
                  const temaAtual =
                    loja.tema_padrao === "escuro" ? "escuro" : "claro";

                  return (
                    <article
                      key={loja.id}
                      className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm font-bold text-slate-900">
                              {loja.nome}
                            </h3>
                            <span className="text-xs text-slate-400">
                              /{loja.slug}
                            </span>
                          </div>

                          <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                            <span>
                              <strong>Dono:</strong>{" "}
                              {dono
                                ? dono.nome
                                  ? `${dono.nome} (${dono.email})`
                                  : dono.email
                                : "Sem conta vinculada"}
                            </span>
                            {loja.whatsapp && wppLink && (
                              <a
                                href={wppLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="font-medium text-emerald-700 hover:underline"
                              >
                                WhatsApp: {loja.whatsapp} ↗
                              </a>
                            )}
                          </div>
                        </div>

                        {loja.slug && (
                          <a
                            href={`/${loja.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="shrink-0 text-xs font-semibold text-indigo-600 hover:underline"
                          >
                            Abrir vitrine ↗
                          </a>
                        )}
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap gap-2">
                          {MODULOS.map((mod) => {
                            const ativo = Boolean(loja[mod.key]);
                            return (
                              <button
                                key={mod.key}
                                type="button"
                                disabled={salvandoId === `loja-${loja.id}`}
                                onClick={() => alternarModuloLoja(loja, mod.key)}
                                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition disabled:opacity-50 ${
                                  ativo
                                    ? "bg-slate-900 text-white shadow-xs"
                                    : "border border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100"
                                }`}
                              >
                                {ativo ? "✓ " : "+ "}
                                {mod.label}
                              </button>
                            );
                          })}
                        </div>

                        {/* Seletor de Tema Padrão */}
                        <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
                          <span className="px-2 text-[11px] font-semibold text-slate-500">
                            Tema:
                          </span>
                          <button
                            type="button"
                            disabled={salvandoId === `loja-${loja.id}`}
                            onClick={() => atualizarTemaLoja(loja, "claro")}
                            className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition disabled:opacity-50 ${
                              temaAtual === "claro"
                                ? "bg-white text-slate-900 shadow-xs"
                                : "text-slate-500 hover:text-slate-800"
                            }`}
                          >
                            ☀️ Claro
                          </button>
                          <button
                            type="button"
                            disabled={salvandoId === `loja-${loja.id}`}
                            onClick={() => atualizarTemaLoja(loja, "escuro")}
                            className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition disabled:opacity-50 ${
                              temaAtual === "escuro"
                                ? "bg-slate-900 text-white shadow-xs"
                                : "text-slate-500 hover:text-slate-800"
                            }`}
                          >
                            🌙 Escuro
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>

            {/* Seção 2: Contas de Clientes */}
            <section>
              <h2 className="text-base font-bold text-slate-900">
                Contas de Clientes ({perfis.length})
              </h2>

              <div className="mt-4 space-y-3">
                {perfis.map((perfil) => {
                  const lojasDoCliente = lojas.filter(
                    (l) => l.user_id === perfil.id
                  );

                  return (
                    <article
                      key={perfil.id}
                      className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            type="text"
                            defaultValue={perfil.nome || ""}
                            placeholder="Adicionar nome do cliente..."
                            disabled={salvandoId === `perfil-${perfil.id}`}
                            onBlur={(e) => {
                              const novoNome = e.target.value.trim();
                              if (novoNome !== (perfil.nome || "")) {
                                atualizarPerfil(perfil.id, {
                                  nome: novoNome || null,
                                });
                              }
                            }}
                            className="w-full max-w-xs rounded-lg border border-transparent bg-slate-50 px-2.5 py-1 text-sm font-bold text-slate-900 placeholder:font-normal placeholder:text-slate-400 hover:border-slate-200 focus:border-slate-300 focus:bg-white focus:outline-none"
                          />
                          <span
                            className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              perfil.ativo
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-red-50 text-red-700"
                            }`}
                          >
                            {perfil.ativo ? "Ativo" : "Pausado"}
                          </span>
                        </div>

                        <p className="mt-1 px-2.5 text-xs text-slate-500">
                          {perfil.email || perfil.id} · Limite:{" "}
                          {lojasDoCliente.length}/{perfil.limite_lojas}{" "}
                          {perfil.limite_lojas === 1 ? "loja" : "lojas"}
                        </p>

                        {lojasDoCliente.length > 0 && (
                          <p className="mt-1 px-2.5 text-xs text-slate-600">
                            <strong>Vitrines:</strong>{" "}
                            {lojasDoCliente.map((l) => l.nome).join(", ")}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-3">
                        <input
                          type="number"
                          min={1}
                          max={50}
                          value={perfil.limite_lojas}
                          disabled={salvandoId === `perfil-${perfil.id}`}
                          onChange={(e) =>
                            atualizarPerfil(perfil.id, {
                              limite_lojas: Number(e.target.value) || 1,
                            })
                          }
                          title="Limite de lojas"
                          className="w-16 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-center text-xs font-semibold text-slate-800"
                        />

                        <button
                          type="button"
                          disabled={salvandoId === `perfil-${perfil.id}`}
                          onClick={() =>
                            atualizarPerfil(perfil.id, { ativo: !perfil.ativo })
                          }
                          className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                            perfil.ativo
                              ? "border border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                              : "border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                          }`}
                        >
                          {perfil.ativo ? "Pausar conta" : "Reativar"}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          </div>
        )}
      </div>
    </main>
  );
}