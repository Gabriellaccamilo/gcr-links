"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { NOME_PLATAFORMA } from "@/lib/marca";

type Perfil = {
  id: string;
  email: string | null;
  nome: string | null;
  telefone: string | null;
  limite_lojas: number;
  permite_produtos: boolean;
  ativo: boolean;
  criado_em: string;
};

type LojaResumo = {
  id: number;
  user_id: string | null;
  nome: string;
  slug: string | null;
  whatsapp: string | null;
  cor_primaria: string | null;
};

const ADMIN_ID = "03d30a02-b870-4623-8a64-5c9b0528ddad";

function limparWhatsapp(numero: string) {
  const digitos = numero.replace(/\D/g, "");
  if (digitos.length <= 11 && !digitos.startsWith("55")) {
    return `55${digitos}`;
  }
  return digitos;
}

export default function PainelAdmin() {
  const [aba, setAba] = useState<"clientes" | "lojas">("clientes");
  const [perfis, setPerfis] = useState<Perfil[]>([]);
  const [lojas, setLojas] = useState<LojaResumo[]>([]);
  const [limitesDigitados, setLimitesDigitados] = useState<Record<string, string>>({});
  const [nomesDigitados, setNomesDigitados] = useState<Record<string, string>>({});
  const [telefonesDigitados, setTelefonesDigitados] = useState<Record<string, string>>({});
  const [verificandoAcesso, setVerificandoAcesso] = useState(true);
  const [carregando, setCarregando] = useState(true);
  const [salvandoId, setSalvandoId] = useState<string | null>(null);
  const [busca, setBusca] = useState("");
  const [erro, setErro] = useState("");

  useEffect(() => {
    verificarAcessoECarregar();
  }, []);

  async function verificarAcessoECarregar() {
    const { data: dadosSessao } = await supabase.auth.getSession();
    const usuario = dadosSessao?.session?.user;

    if (!usuario || usuario.id !== ADMIN_ID) {
      window.location.href = "/";
      return;
    }

    setVerificandoAcesso(false);
    await carregarDados();
  }

  async function carregarDados() {
    setCarregando(true);
    setErro("");

    const [{ data: dadosPerfis, error: erroPerfis }, { data: dadosLojas }] =
      await Promise.all([
        supabase
          .from("perfis")
          .select("*")
          .order("criado_em", { ascending: false }),
        supabase
          .from("lojas")
          .select("id, user_id, nome, slug, whatsapp, cor_primaria")
          .order("id", { ascending: false }),
      ]);

    if (erroPerfis) {
      setErro("Erro ao carregar clientes: " + erroPerfis.message);
    } else {
      const lista = (dadosPerfis || []) as Perfil[];
      setPerfis(lista);

      const mapaLimites: Record<string, string> = {};
      const mapaNomes: Record<string, string> = {};
      const mapaTelefones: Record<string, string> = {};

      lista.forEach((p) => {
        mapaLimites[p.id] = String(p.limite_lojas);
        mapaNomes[p.id] = p.nome || "";
        mapaTelefones[p.id] = p.telefone || "";
      });

      setLimitesDigitados(mapaLimites);
      setNomesDigitados(mapaNomes);
      setTelefonesDigitados(mapaTelefones);
    }

    setLojas((dadosLojas as LojaResumo[]) || []);
    setCarregando(false);
  }

  async function atualizarPerfil(
    id: string,
    alteracoes: Partial<
      Pick<Perfil, "nome" | "telefone" | "limite_lojas" | "permite_produtos" | "ativo">
    >
  ) {
    setSalvandoId(id);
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
      if (alteracoes.limite_lojas !== undefined) {
        setLimitesDigitados((prev) => ({
          ...prev,
          [id]: String(alteracoes.limite_lojas),
        }));
      }
      if (alteracoes.nome !== undefined) {
        setNomesDigitados((prev) => ({
          ...prev,
          [id]: alteracoes.nome || "",
        }));
      }
      if (alteracoes.telefone !== undefined) {
        setTelefonesDigitados((prev) => ({
          ...prev,
          [id]: alteracoes.telefone || "",
        }));
      }
    }

    setSalvandoId(null);
  }

  async function salvarContato(perfil: Perfil) {
    const novoNome = (nomesDigitados[perfil.id] ?? "").trim();
    const novoTelefone = (telefonesDigitados[perfil.id] ?? "").trim();

    await atualizarPerfil(perfil.id, {
      nome: novoNome || null,
      telefone: novoTelefone || null,
    });
  }

  async function salvarLimiteDigitado(perfil: Perfil) {
    const valorTexto = limitesDigitados[perfil.id] ?? String(perfil.limite_lojas);
    const numero = Number(valorTexto);

    if (Number.isNaN(numero) || numero < 0 || !Number.isInteger(numero)) {
      setErro("Digite um número inteiro válido (0 ou maior) para o limite de lojas.");
      setLimitesDigitados((prev) => ({
        ...prev,
        [perfil.id]: String(perfil.limite_lojas),
      }));
      return;
    }

    if (numero === perfil.limite_lojas) return;

    await atualizarPerfil(perfil.id, { limite_lojas: numero });
  }

  if (verificandoAcesso) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-sm font-medium text-slate-500">Verificando acesso...</p>
      </main>
    );
  }

  const mapaPerfis: Record<string, Perfil> = {};
  const contagemLojas: Record<string, number> = {};
  perfis.forEach((p) => {
    mapaPerfis[p.id] = p;
  });
  lojas.forEach((l) => {
    if (l.user_id) {
      contagemLojas[l.user_id] = (contagemLojas[l.user_id] || 0) + 1;
    }
  });

  const termo = busca.toLowerCase();
  const perfisFiltrados = perfis.filter(
    (p) =>
      (p.email || "").toLowerCase().includes(termo) ||
      (p.nome || "").toLowerCase().includes(termo) ||
      (p.telefone || "").toLowerCase().includes(termo)
  );

  const lojasFiltradas = lojas.filter((l) => {
    const dono = l.user_id ? mapaPerfis[l.user_id] : null;
    return (
      l.nome.toLowerCase().includes(termo) ||
      (l.slug || "").toLowerCase().includes(termo) ||
      (dono?.nome || "").toLowerCase().includes(termo) ||
      (dono?.email || "").toLowerCase().includes(termo)
    );
  });

  const totalAtivos = perfis.filter((p) => p.ativo).length;
  const totalComProdutos = perfis.filter((p) => p.permite_produtos).length;

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      {/* Barra superior */}
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-4 md:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-sm font-bold text-white shadow-sm">
              {NOME_PLATAFORMA.charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight text-slate-900">
                  {NOME_PLATAFORMA}
                </h1>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                  Super Admin
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Controle de clientes, contatos, planos e lojas
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a
              href="/"
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
            >
              Minhas lojas
            </a>
            <button
              onClick={async () => {
                await supabase.auth.signOut();
                window.location.href = "/login";
              }}
              className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800"
            >
              Sair
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-5 py-8 md:px-8">
        {/* Cards de resumo */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Clientes
            </p>
            <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
              {perfis.length}
            </p>
            <p className="mt-1 text-xs text-slate-500">Contas cadastradas</p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Ativos
            </p>
            <p className="mt-2 text-3xl font-bold tracking-tight text-emerald-600">
              {totalAtivos}
            </p>
            <p className="mt-1 text-xs text-slate-500">Com acesso liberado</p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Plano Completo
            </p>
            <p className="mt-2 text-3xl font-bold tracking-tight text-indigo-600">
              {totalComProdutos}
            </p>
            <p className="mt-1 text-xs text-slate-500">Catálogo de produtos ativo</p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Lojas no ar
            </p>
            <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
              {lojas.length}
            </p>
            <p className="mt-1 text-xs text-slate-500">Total criado na plataforma</p>
          </div>
        </section>

        {/* Seção principal com abas */}
        <section className="mt-8 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 px-6 py-5">
            <div className="flex items-center gap-2 rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => {
                  setAba("clientes");
                  setBusca("");
                }}
                className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
                  aba === "clientes"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Clientes ({perfis.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setAba("lojas");
                  setBusca("");
                }}
                className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
                  aba === "lojas"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Todas as lojas ({lojas.length})
              </button>
            </div>

            <input
              type="text"
              placeholder={
                aba === "clientes"
                  ? "Buscar por nome, e-mail ou telefone..."
                  : "Buscar por loja, slug ou cliente..."
              }
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              className="w-full max-w-xs rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10"
            />
          </div>

          {erro && (
            <div className="mx-6 mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {erro}
            </div>
          )}

          {carregando ? (
            <p className="py-12 text-center text-sm text-slate-500">
              Carregando dados...
            </p>
          ) : aba === "clientes" ? (
            perfisFiltrados.length === 0 ? (
              <p className="py-12 text-center text-sm text-slate-500">
                Nenhum cliente encontrado.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50/70 text-xs uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-6 py-3.5 font-semibold">Cliente / Contato</th>
                      <th className="px-4 py-3.5 font-semibold">Uso</th>
                      <th className="px-4 py-3.5 font-semibold">Limite</th>
                      <th className="px-4 py-3.5 font-semibold">Plano</th>
                      <th className="px-6 py-3.5 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {perfisFiltrados.map((perfil) => {
                      const usadas = contagemLojas[perfil.id] || 0;
                      const salvando = salvandoId === perfil.id;
                      const ehAdmin = perfil.id === ADMIN_ID;
                      const valorInput =
                        limitesDigitados[perfil.id] ?? String(perfil.limite_lojas);
                      const limiteAlterado =
                        Number(valorInput) !== perfil.limite_lojas;
                      const nomeInput = nomesDigitados[perfil.id] ?? "";
                      const telInput = telefonesDigitados[perfil.id] ?? "";
                      const contatoAlterado =
                        nomeInput.trim() !== (perfil.nome || "") ||
                        telInput.trim() !== (perfil.telefone || "");

                      return (
                        <tr
                          key={perfil.id}
                          className="transition hover:bg-slate-50/80"
                        >
                          <td className="px-6 py-4">
                            <div className="space-y-1.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <input
                                  type="text"
                                  placeholder="Nome do cliente"
                                  value={nomeInput}
                                  disabled={salvando}
                                  onChange={(e) =>
                                    setNomesDigitados((prev) => ({
                                      ...prev,
                                      [perfil.id]: e.target.value,
                                    }))
                                  }
                                  className="w-44 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-900 placeholder:font-normal placeholder:text-slate-400 focus:border-slate-400 focus:outline-none"
                                />
                                <input
                                  type="text"
                                  placeholder="WhatsApp / Tel"
                                  value={telInput}
                                  disabled={salvando}
                                  onChange={(e) =>
                                    setTelefonesDigitados((prev) => ({
                                      ...prev,
                                      [perfil.id]: e.target.value,
                                    }))
                                  }
                                  className="w-36 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-800 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none"
                                />
                                {contatoAlterado && (
                                  <button
                                    type="button"
                                    disabled={salvando}
                                    onClick={() => salvarContato(perfil)}
                                    className="rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                                  >
                                    Salvar
                                  </button>
                                )}
                                {perfil.telefone && !contatoAlterado && (
                                  <a
                                    href={`https://wa.me/${limparWhatsapp(
                                      perfil.telefone
                                    )}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="rounded-lg bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100"
                                  >
                                    WhatsApp ↗
                                  </a>
                                )}
                              </div>
                              <p className="text-xs text-slate-500">
                                {perfil.email || "Sem e-mail"}
                                {ehAdmin && (
                                  <span className="ml-2 rounded-md bg-slate-900 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                                    Você
                                  </span>
                                )}
                              </p>
                            </div>
                          </td>

                          <td className="px-4 py-4">
                            <span className="inline-flex items-center rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                              {usadas} de {perfil.limite_lojas}
                            </span>
                          </td>

                          <td className="px-4 py-4">
                            <div className="flex items-center gap-2">
                              <input
                                type="number"
                                min={0}
                                step={1}
                                disabled={salvando}
                                value={valorInput}
                                onChange={(e) =>
                                  setLimitesDigitados((prev) => ({
                                    ...prev,
                                    [perfil.id]: e.target.value,
                                  }))
                                }
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") {
                                    salvarLimiteDigitado(perfil);
                                  }
                                }}
                                className="w-18 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-center text-sm font-semibold text-slate-900 focus:border-slate-400 focus:outline-none disabled:opacity-50"
                              />
                              {limiteAlterado && (
                                <button
                                  type="button"
                                  disabled={salvando}
                                  onClick={() => salvarLimiteDigitado(perfil)}
                                  className="rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                                >
                                  Salvar
                                </button>
                              )}
                            </div>
                          </td>

                          <td className="px-4 py-4">
                            <select
                              disabled={salvando}
                              value={perfil.permite_produtos ? "completo" : "basico"}
                              onChange={(e) =>
                                atualizarPerfil(perfil.id, {
                                  permite_produtos: e.target.value === "completo",
                                })
                              }
                              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:border-slate-400 focus:outline-none disabled:opacity-50"
                            >
                              <option value="basico">
                                Básico (Links e contato)
                              </option>
                              <option value="completo">
                                Completo (Com produtos)
                              </option>
                            </select>
                          </td>

                          <td className="px-6 py-4">
                            <button
                              type="button"
                              disabled={salvando || ehAdmin}
                              onClick={() =>
                                atualizarPerfil(perfil.id, {
                                  ativo: !perfil.ativo,
                                })
                              }
                              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${
                                perfil.ativo
                                  ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80 hover:bg-emerald-100"
                                  : "bg-red-50 text-red-700 ring-1 ring-red-200/80 hover:bg-red-100"
                              }`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                  perfil.ativo ? "bg-emerald-500" : "bg-red-500"
                                }`}
                              />
                              {perfil.ativo ? "Ativo" : "Desativado"}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )
          ) : lojasFiltradas.length === 0 ? (
            <p className="py-12 text-center text-sm text-slate-500">
              Nenhuma loja cadastrada ainda.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50/70 text-xs uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-6 py-3.5 font-semibold">Loja</th>
                    <th className="px-4 py-3.5 font-semibold">Cliente (Dono)</th>
                    <th className="px-4 py-3.5 font-semibold">Contato</th>
                    <th className="px-6 py-3.5 font-semibold text-right">Mini site</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {lojasFiltradas.map((loja) => {
                    const dono = loja.user_id ? mapaPerfis[loja.user_id] : null;

                    return (
                      <tr key={loja.id} className="transition hover:bg-slate-50/80">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div
                              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white"
                              style={{
                                backgroundColor: loja.cor_primaria || "#0f172a",
                              }}
                            >
                              {loja.nome.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <p className="font-semibold text-slate-900">
                                {loja.nome}
                              </p>
                              <p className="text-xs text-slate-400">
                                /{loja.slug || "sem-slug"}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-4">
                          <p className="font-semibold text-slate-800">
                            {dono?.nome || "Nome não informado"}
                          </p>
                          <p className="text-xs text-slate-500">
                            {dono?.email || "Sem e-mail vinculado"}
                          </p>
                        </td>

                        <td className="px-4 py-4 text-xs text-slate-600">
                          {dono?.telefone || loja.whatsapp || "—"}
                        </td>

                        <td className="px-6 py-4 text-right">
                          {loja.slug && (
                            <a
                              href={`/${loja.slug}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
                            >
                              Abrir ↗
                            </a>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}