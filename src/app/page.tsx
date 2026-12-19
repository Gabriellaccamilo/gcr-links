"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { NOME_PLATAFORMA } from "@/lib/marca";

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
  limite_produtos: number | null;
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

type Perfil = {
  id: string;
  email: string | null;
  limite_lojas: number;
  permite_produtos: boolean;
  ativo: boolean;
};

const ADMIN_ID = "03d30a02-b870-4623-8a64-5c9b0528ddad";
const LIMITE_FOTOS_PRODUTO = 5;

function gerarSlug(texto: string) {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

function formatarPreco(valor: number) {
  return valor.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

async function comprimirImagem(
  arquivo: File,
  larguraMax = 1000,
  qualidade = 0.78
): Promise<Blob> {
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(arquivo);
    img.onload = () => {
      URL.revokeObjectURL(url);
      let { width, height } = img;
      if (width > larguraMax) {
        height = Math.round((height * larguraMax) / width);
        width = larguraMax;
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return resolve(arquivo);
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => resolve(blob || arquivo),
        "image/jpeg",
        qualidade
      );
    };
    img.onerror = () => resolve(arquivo);
    img.src = url;
  });
}

export default function Home() {
  const [usuarioId, setUsuarioId] = useState<string | null>(null);
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [ehAdmin, setEhAdmin] = useState(false);
  const [verificandoAcesso, setVerificandoAcesso] = useState(true);

  const [lojas, setLojas] = useState<Loja[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [menuAberto, setMenuAberto] = useState(false);
  const [lojaCopiadaId, setLojaCopiadaId] = useState<number | null>(null);

  // Formulário de loja
  const [mostrarFormLoja, setMostrarFormLoja] = useState(false);
  const [editandoLojaId, setEditandoLojaId] = useState<number | null>(null);
  const [editandoLojaPermiteLinks, setEditandoLojaPermiteLinks] = useState(false);
  const [nome, setNome] = useState("");
  const [slug, setSlug] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [whatsappRotulo, setWhatsappRotulo] = useState("");
  const [whatsappMensagem, setWhatsappMensagem] = useState("");
  const [whatsappsExtras, setWhatsappsExtras] = useState<WhatsappExtra[]>([]);
  const [linksExtras, setLinksExtras] = useState<LinkExtra[]>([]);
  const [descricao, setDescricao] = useState("");
  const [diferenciais, setDiferenciais] = useState("");
  const [corPrimaria, setCorPrimaria] = useState("#0f172a");
  const [instagram, setInstagram] = useState("");
  const [endereco, setEndereco] = useState("");
  const [horarioFuncionamento, setHorarioFuncionamento] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [enviandoLogo, setEnviandoLogo] = useState(false);
  const [salvandoLoja, setSalvandoLoja] = useState(false);

  // Gerenciamento de produtos
  const [lojaSelecionada, setLojaSelecionada] = useState<Loja | null>(null);
  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [carregandoProdutos, setCarregandoProdutos] = useState(false);
  const [editandoProdId, setEditandoProdId] = useState<number | null>(null);
  const [prodNome, setProdNome] = useState("");
  const [prodCategoria, setProdCategoria] = useState("");
  const [prodTamanhos, setProdTamanhos] = useState("");
  const [prodDescricao, setProdDescricao] = useState("");
  const [prodWhatsappMensagem, setProdWhatsappMensagem] = useState("");
  const [prodPreco, setProdPreco] = useState("");
  const [prodPrecoParcelado, setProdPrecoParcelado] = useState("");
  const [prodImagemUrl, setProdImagemUrl] = useState("");
  const [prodImagensUrls, setProdImagensUrls] = useState<string[]>([]);
  const [prodDisponivel, setProdDisponivel] = useState(true);
  const [prodDestaque, setProdDestaque] = useState(false);
  const [enviandoFotoProd, setEnviandoFotoProd] = useState(false);
  const [salvandoProduto, setSalvandoProduto] = useState(false);

  useEffect(() => {
    verificarSessaoECarregar();
  }, []);

  function copiarLinkLoja(loja: Loja) {
    if (!loja.slug) return;
    const url = `${window.location.origin}/${loja.slug}`;
    navigator.clipboard.writeText(url);
    setLojaCopiadaId(loja.id);
    setTimeout(() => setLojaCopiadaId(null), 2000);
  }

  async function verificarSessaoECarregar() {
    const { data: dadosSessao } = await supabase.auth.getSession();
    const usuario = dadosSessao?.session?.user;

    if (!usuario) {
      window.location.href = "/login";
      return;
    }

    setUsuarioId(usuario.id);
    const admin = usuario.id === ADMIN_ID;
    setEhAdmin(admin);

    const { data: dadosPerfil } = await supabase
      .from("perfis")
      .select("*")
      .eq("id", usuario.id)
      .maybeSingle();

    if (dadosPerfil) {
      setPerfil(dadosPerfil);
    }

    setVerificandoAcesso(false);
    await carregarLojas(usuario.id);
  }

  async function carregarLojas(uid: string) {
    setCarregando(true);
    setErro("");

    const { data, error } = await supabase
      .from("lojas")
      .select("*")
      .eq("user_id", uid)
      .order("id", { ascending: false });

    if (error) {
      setErro("Erro ao carregar lojas: " + error.message);
    } else {
      setLojas(data || []);
    }

    setCarregando(false);
  }

  function limparFormularioLoja() {
    setEditandoLojaId(null);
    setEditandoLojaPermiteLinks(false);
    setNome("");
    setSlug("");
    setWhatsapp("");
    setWhatsappRotulo("");
    setWhatsappMensagem("");
    setWhatsappsExtras([]);
    setLinksExtras([]);
    setDescricao("");
    setDiferenciais("");
    setCorPrimaria("#0f172a");
    setInstagram("");
    setEndereco("");
    setHorarioFuncionamento("");
    setLogoUrl("");
  }

  function abrirEdicaoLoja(loja: Loja) {
    setEditandoLojaId(loja.id);
    setEditandoLojaPermiteLinks(Boolean(loja.permite_links_extras));
    setNome(loja.nome);
    setSlug(loja.slug || "");
    setWhatsapp(loja.whatsapp);
    setWhatsappRotulo(loja.whatsapp_rotulo || "");
    setWhatsappMensagem(loja.whatsapp_mensagem || "");
    setWhatsappsExtras(
      Array.isArray(loja.whatsapps_extras) ? loja.whatsapps_extras : []
    );
    setLinksExtras(Array.isArray(loja.links_extras) ? loja.links_extras : []);
    setDescricao(loja.descricao || "");
    setDiferenciais(loja.diferenciais || "");
    setCorPrimaria(loja.cor_primaria || "#0f172a");
    setInstagram(loja.instagram || "");
    setEndereco(loja.endereco || "");
    setHorarioFuncionamento(loja.horario_funcionamento || "");
    setLogoUrl(loja.logo_url || "");
    setMostrarFormLoja(true);
    setLojaSelecionada(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function adicionarWhatsappExtra() {
    setWhatsappsExtras((prev) => [
      ...prev,
      { rotulo: "", numero: "", mensagem: "" },
    ]);
  }

  function atualizarWhatsappExtra(
    index: number,
    campo: keyof WhatsappExtra,
    valor: string
  ) {
    setWhatsappsExtras((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [campo]: valor } : item))
    );
  }

  function removerWhatsappExtra(index: number) {
    setWhatsappsExtras((prev) => prev.filter((_, i) => i !== index));
  }

  function adicionarLinkExtra() {
    setLinksExtras((prev) => [...prev, { rotulo: "", url: "" }]);
  }

  function atualizarLinkExtra(
    index: number,
    campo: keyof LinkExtra,
    valor: string
  ) {
    setLinksExtras((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [campo]: valor } : item))
    );
  }

  function removerLinkExtra(index: number) {
    setLinksExtras((prev) => prev.filter((_, i) => i !== index));
  }

  async function fazerUploadLogo(e: React.ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0];
    if (!arquivo || !usuarioId) return;

    setEnviandoLogo(true);
    setErro("");

    const logoLeve = await comprimirImagem(arquivo, 500, 0.8);
    const nomeArquivo = `${usuarioId}-logo-${Date.now()}.jpg`;

    const { error: erroUpload } = await supabase.storage
      .from("logos")
      .upload(nomeArquivo, logoLeve, {
        upsert: true,
        contentType: "image/jpeg",
      });

    if (erroUpload) {
      setErro("Erro ao enviar logo: " + erroUpload.message);
      setEnviandoLogo(false);
      return;
    }

    const { data } = supabase.storage.from("logos").getPublicUrl(nomeArquivo);
    setLogoUrl(data.publicUrl);
    setEnviandoLogo(false);
  }

  async function fazerUploadFotoProduto(e: React.ChangeEvent<HTMLInputElement>) {
    const arquivos = Array.from(e.target.files || []);
    if (arquivos.length === 0 || !usuarioId) return;

    const vagasRestantes = LIMITE_FOTOS_PRODUTO - prodImagensUrls.length;
    if (vagasRestantes <= 0) {
      setErro(`Limite de ${LIMITE_FOTOS_PRODUTO} fotos por produto atingido.`);
      e.target.value = "";
      return;
    }

    const arquivosPermitidos = arquivos.slice(0, vagasRestantes);
    if (arquivos.length > vagasRestantes) {
      setErro(
        `Você só pode ter até ${LIMITE_FOTOS_PRODUTO} fotos por produto. Apenas as primeiras ${vagasRestantes} foram enviadas.`
      );
    } else {
      setErro("");
    }

    setEnviandoFotoProd(true);
    const novasUrls: string[] = [];

    for (const arquivo of arquivosPermitidos) {
      const imagemLeve = await comprimirImagem(arquivo, 1000, 0.78);
      const nomeArquivo = `${usuarioId}-prod-${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 7)}.jpg`;

      const { error: erroUpload } = await supabase.storage
        .from("logos")
        .upload(nomeArquivo, imagemLeve, {
          upsert: true,
          contentType: "image/jpeg",
        });

      if (erroUpload) {
        setErro("Erro ao enviar foto: " + erroUpload.message);
        continue;
      }

      const { data } = supabase.storage.from("logos").getPublicUrl(nomeArquivo);
      novasUrls.push(data.publicUrl);
    }

    setProdImagensUrls((prev) => {
      const atualizado = [...prev, ...novasUrls];
      if (!prodImagemUrl && atualizado.length > 0) {
        setProdImagemUrl(atualizado[0]);
      }
      return atualizado;
    });

    setEnviandoFotoProd(false);
    e.target.value = "";
  }

  function removerFotoProduto(urlRemover: string) {
    setProdImagensUrls((prev) => {
      const atualizado = prev.filter((u) => u !== urlRemover);
      if (prodImagemUrl === urlRemover) {
        setProdImagemUrl(atualizado[0] || "");
      }
      return atualizado;
    });
  }

  async function salvarLoja(e: React.FormEvent) {
    e.preventDefault();
    if (!usuarioId) return;

    setSalvandoLoja(true);
    setErro("");

    const slugFinal = gerarSlug(slug || nome);
    const extrasLimpos = whatsappsExtras.filter(
      (w) => w.numero && w.numero.trim() !== ""
    );
    const linksLimpos = linksExtras.filter(
      (l) => l.url && l.url.trim() !== "" && l.rotulo && l.rotulo.trim() !== ""
    );

    const payload = {
      nome: nome.trim(),
      slug: slugFinal,
      whatsapp: whatsapp.trim(),
      whatsapp_rotulo: whatsappRotulo.trim() || null,
      whatsapp_mensagem: whatsappMensagem.trim() || null,
      whatsapps_extras: extrasLimpos,
      links_extras: linksLimpos,
      descricao: descricao.trim() || null,
      diferenciais: diferenciais.trim() || null,
      cor_primaria: corPrimaria || "#0f172a",
      instagram: instagram.trim() || null,
      endereco: endereco.trim() || null,
      horario_funcionamento: horarioFuncionamento.trim() || null,
      logo_url: logoUrl.trim() || null,
    };

    if (editandoLojaId) {
      const { error } = await supabase
        .from("lojas")
        .update(payload)
        .eq("id", editandoLojaId);

      if (error) {
        setErro("Erro ao atualizar: " + error.message);
      } else {
        limparFormularioLoja();
        setMostrarFormLoja(false);
        await carregarLojas(usuarioId);
      }
    } else {
      const { error } = await supabase.from("lojas").insert([
        {
          ...payload,
          user_id: usuarioId,
        },
      ]);

      if (error) {
        setErro("Erro ao cadastrar: " + error.message);
      } else {
        limparFormularioLoja();
        setMostrarFormLoja(false);
        await carregarLojas(usuarioId);
      }
    }

    setSalvandoLoja(false);
  }

  async function excluirLoja(id: number) {
    if (!usuarioId) return;
    if (!confirm("Tem certeza que deseja excluir esta loja?")) return;

    const { error } = await supabase.from("lojas").delete().eq("id", id);

    if (error) {
      setErro("Erro ao excluir: " + error.message);
    } else {
      if (lojaSelecionada?.id === id) {
        setLojaSelecionada(null);
      }
      await carregarLojas(usuarioId);
    }
  }

  async function abrirProdutos(loja: Loja) {
    setLojaSelecionada(loja);
    setMostrarFormLoja(false);
    setCarregandoProdutos(true);
    limparFormularioProduto();
    setErro("");

    const { data, error } = await supabase
  .from("produtos")
  .select("*")
  .eq("loja_id", loja.id)
  .order("destaque", { ascending: false, nullsFirst: false })
  .order("id", { ascending: false });

    if (error) {
      setErro("Erro ao carregar produtos: " + error.message);
    } else {
      setProdutos(data || []);
    }

    setCarregandoProdutos(false);
  }

  function limparFormularioProduto() {
    setEditandoProdId(null);
    setProdNome("");
    setProdCategoria("");
    setProdTamanhos("");
    setProdDescricao("");
    setProdWhatsappMensagem("");
    setProdPreco("");
    setProdPrecoParcelado("");
    setProdImagemUrl("");
    setProdImagensUrls([]);
    setProdDisponivel(true);
    setProdDestaque(false);
  }

  function abrirEdicaoProduto(produto: Produto) {
    setEditandoProdId(produto.id);
    setProdNome(produto.nome);
    setProdCategoria(produto.categoria || "");
    setProdTamanhos(produto.tamanhos || "");
    setProdDescricao(produto.descricao || "");
    setProdWhatsappMensagem(produto.whatsapp_mensagem || "");
    setProdPreco(String(produto.preco).replace(".", ","));
    setProdPrecoParcelado(produto.preco_parcelado || "");
    setProdImagemUrl(produto.imagem_url || "");
    const listaExistente =
      Array.isArray(produto.imagens_urls) && produto.imagens_urls.length > 0
        ? produto.imagens_urls
        : produto.imagem_url
        ? [produto.imagem_url]
        : [];
    setProdImagensUrls(listaExistente);
    setProdDisponivel(produto.disponivel ?? true);
    setProdDestaque(Boolean(produto.destaque));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function alternarDisponibilidadeProduto(produto: Produto) {
    if (!lojaSelecionada) return;
    const novoStatus = !(produto.disponivel ?? true);

    const { error } = await supabase
      .from("produtos")
      .update({ disponivel: novoStatus })
      .eq("id", produto.id);

    if (error) {
      setErro("Erro ao atualizar disponibilidade: " + error.message);
    } else {
      setProdutos((prev) =>
        prev.map((p) =>
          p.id === produto.id ? { ...p, disponivel: novoStatus } : p
        )
      );
    }
  }

  async function salvarProduto(e: React.FormEvent) {
    e.preventDefault();
    if (!lojaSelecionada) return;

    setSalvandoProduto(true);
    setErro("");

    const limiteProdutos = lojaSelecionada.limite_produtos ?? 50;
    if (!editandoProdId && !ehAdmin && produtos.length >= limiteProdutos) {
      setErro(
        `Você atingiu o limite de ${limiteProdutos} produtos do seu plano.`
      );
      setSalvandoProduto(false);
      return;
    }

    const precoNumerico = Number(prodPreco.replace(",", "."));
    if (Number.isNaN(precoNumerico) || precoNumerico < 0) {
      setErro("Digite um preço válido.");
      setSalvandoProduto(false);
      return;
    }

    const payload = {
      nome: prodNome.trim(),
      categoria: prodCategoria.trim() || null,
      tamanhos: prodTamanhos.trim() || null,
      descricao: prodDescricao.trim() || null,
      whatsapp_mensagem: prodWhatsappMensagem.trim() || null,
      preco: precoNumerico,
      preco_parcelado: prodPrecoParcelado.trim() || null,
      imagem_url: prodImagensUrls[0] || prodImagemUrl.trim() || null,
      imagens_urls: prodImagensUrls,
      disponivel: prodDisponivel,
      destaque: prodDestaque,
    };

    if (editandoProdId) {
      const { error } = await supabase
        .from("produtos")
        .update(payload)
        .eq("id", editandoProdId);

      if (error) {
        setErro("Erro ao atualizar produto: " + error.message);
      } else {
        limparFormularioProduto();
        await abrirProdutos(lojaSelecionada);
      }
    } else {
      const { error } = await supabase.from("produtos").insert([
        {
          loja_id: lojaSelecionada.id,
          ...payload,
        },
      ]);

      if (error) {
        setErro("Erro ao adicionar produto: " + error.message);
      } else {
        limparFormularioProduto();
        await abrirProdutos(lojaSelecionada);
      }
    }

    setSalvandoProduto(false);
  }

  async function excluirProduto(id: number) {
    if (!lojaSelecionada) return;
    if (!confirm("Excluir este produto?")) return;

    const { error } = await supabase.from("produtos").delete().eq("id", id);

    if (error) {
      setErro("Erro ao excluir produto: " + error.message);
    } else {
      if (editandoProdId === id) {
        limparFormularioProduto();
      }
      await abrirProdutos(lojaSelecionada);
    }
  }

  if (verificandoAcesso) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-sm font-medium text-slate-500">Carregando painel...</p>
      </main>
    );
  }

  const limiteLojas = perfil?.limite_lojas ?? 1;
  const atingiuLimite = !ehAdmin && lojas.length >= limiteLojas;
  const contaDesativada = !ehAdmin && perfil && !perfil.ativo;

  const mostrarLinksNoForm = ehAdmin || editandoLojaPermiteLinks;
  const mostrarCampoCategoria = Boolean(lojaSelecionada?.permite_filtros);
  const mostrarCampoTamanhos = Boolean(lojaSelecionada?.permite_tamanhos);

  return (
    <main className="flex min-h-screen flex-col bg-slate-50 text-slate-900 md:flex-row">
      {/* Barra superior (celular) */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200/80 bg-white/90 px-5 py-3.5 backdrop-blur-md md:hidden">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-xs font-bold text-white">
            {NOME_PLATAFORMA.charAt(0).toUpperCase()}
          </div>
          <h1 className="text-base font-bold tracking-tight text-slate-900">
            {NOME_PLATAFORMA}
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setMenuAberto(!menuAberto)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          aria-label="Abrir menu"
        >
          {menuAberto ? "Fechar ✕" : "Menu ☰"}
        </button>
      </header>

      {menuAberto && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/30 backdrop-blur-[1px] md:hidden"
          onClick={() => setMenuAberto(false)}
        />
      )}

      {/* Menu lateral */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 transform flex-col justify-between border-r border-slate-200/80 bg-white p-6 transition-transform duration-200 md:static md:translate-x-0 ${
          menuAberto ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-sm font-bold text-white shadow-sm">
                {NOME_PLATAFORMA.charAt(0).toUpperCase()}
              </div>
              <div>
                <h1 className="text-base font-bold tracking-tight text-slate-900">
                  {NOME_PLATAFORMA}
                </h1>
                <p className="text-[11px] font-medium text-slate-400">
                  {ehAdmin ? "Administrador" : "Painel do Cliente"}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMenuAberto(false)}
              className="rounded-lg px-2 py-1 text-slate-400 hover:bg-slate-100 md:hidden"
            >
              ✕
            </button>
          </div>

          <nav className="mt-8 space-y-1.5">
            <a
              href="/"
              onClick={() => setMenuAberto(false)}
              className="flex items-center rounded-xl bg-slate-900 px-3.5 py-2.5 text-sm font-semibold text-white shadow-xs"
            >
              Minhas lojas
            </a>

            {ehAdmin && (
              <a
                href="/admin"
                onClick={() => setMenuAberto(false)}
                className="flex items-center rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
              >
                Super Admin
              </a>
            )}
          </nav>
        </div>

        <div className="border-t border-slate-100 pt-5">
          {perfil && (
            <div className="mb-4 rounded-xl bg-slate-50 p-3">
              <p className="truncate text-xs font-semibold text-slate-700">
                {perfil.email}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                {ehAdmin
                  ? "Acesso ilimitado"
                  : `${lojas.length}/${limiteLojas} lojas`}
              </p>
            </div>
          )}

          <button
            onClick={async () => {
              await supabase.auth.signOut();
              window.location.href = "/login";
            }}
            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            Sair
          </button>
        </div>
      </aside>

      {/* Conteúdo principal */}
      <section className="flex-1 p-5 md:p-8 lg:p-10">
        <div className="mx-auto max-w-5xl">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                {lojaSelecionada
                  ? `Catálogo · ${lojaSelecionada.nome}`
                  : "Minhas lojas"}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {lojaSelecionada
                  ? "Adicione, edite ou marque como esgotado os produtos desta loja."
                  : "Gerencie suas vitrines, links e informações de contato."}
              </p>
            </div>

            {lojaSelecionada ? (
              <button
                type="button"
                onClick={() => setLojaSelecionada(null)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
              >
                ← Voltar para lojas
              </button>
            ) : (
              !contaDesativada && (
                <button
                  type="button"
                  disabled={atingiuLimite}
                  onClick={() => {
                    if (mostrarFormLoja && !editandoLojaId) {
                      setMostrarFormLoja(false);
                    } else {
                      limparFormularioLoja();
                      setMostrarFormLoja(true);
                    }
                  }}
                  className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {mostrarFormLoja && !editandoLojaId
                    ? "Cancelar"
                    : "+ Nova loja"}
                </button>
              )
            )}
          </div>

          {contaDesativada && (
            <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
              Sua conta está temporariamente desativada. Entre em contato com o
              suporte para reativar suas vitrines.
            </div>
          )}

          {erro && (
            <div className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {erro}
            </div>
          )}

          {!contaDesativada &&
            atingiuLimite &&
            !mostrarFormLoja &&
            !lojaSelecionada && (
              <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                Você atingiu o limite de {limiteLojas}{" "}
                {limiteLojas === 1 ? "loja" : "lojas"} do seu plano atual.
              </div>
            )}

          {/* Formulário de criar / editar loja */}
          {mostrarFormLoja && !lojaSelecionada && (
            <form
              onSubmit={salvarLoja}
              className="mt-6 space-y-5 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <h3 className="text-lg font-bold text-slate-900">
                  {editandoLojaId ? "Editar loja" : "Cadastrar nova loja"}
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    limparFormularioLoja();
                    setMostrarFormLoja(false);
                  }}
                  className="text-sm font-medium text-slate-500 hover:text-slate-900"
                >
                  Fechar
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    Nome da loja *
                  </label>
                  <input
                    type="text"
                    required
                    value={nome}
                    onChange={(e) => {
                      setNome(e.target.value);
                      if (!editandoLojaId) setSlug(gerarSlug(e.target.value));
                    }}
                    placeholder="Ex: Tech Prime"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:border-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    Link personalizado (slug) *
                  </label>
                  <input
                    type="text"
                    required
                    value={slug}
                    onChange={(e) => setSlug(gerarSlug(e.target.value))}
                    placeholder="ex: tech-prime"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:border-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    WhatsApp principal *
                  </label>
                  <input
                    type="text"
                    required
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="Ex: 34999999999"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:border-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    Nome do botão principal
                  </label>
                  <input
                    type="text"
                    value={whatsappRotulo}
                    onChange={(e) => setWhatsappRotulo(e.target.value)}
                    placeholder="Ex: Falar com Vendas"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:border-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-700">
                    Mensagem padrão do WhatsApp principal
                  </label>
                  <input
                    type="text"
                    value={whatsappMensagem}
                    onChange={(e) => setWhatsappMensagem(e.target.value)}
                    placeholder="Ex: Olá! Vim pela sua vitrine e gostaria de mais informações."
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:border-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                  />
                </div>

                {/* WhatsApps extras */}
                <div className="md:col-span-2 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-bold text-slate-800">
                      Botões de WhatsApp extras
                    </h4>
                    <button
                      type="button"
                      onClick={adicionarWhatsappExtra}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      + Adicionar número
                    </button>
                  </div>

                  {whatsappsExtras.length > 0 && (
                    <div className="mt-3 space-y-3">
                      {whatsappsExtras.map((extra, index) => (
                        <div
                          key={index}
                          className="grid grid-cols-1 gap-2 rounded-xl border border-slate-200 bg-white p-3 md:grid-cols-3"
                        >
                          <input
                            type="text"
                            placeholder="Nome do botão"
                            value={extra.rotulo}
                            onChange={(e) =>
                              atualizarWhatsappExtra(
                                index,
                                "rotulo",
                                e.target.value
                              )
                            }
                            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                          />
                          <input
                            type="text"
                            placeholder="Número (com DDD)"
                            value={extra.numero}
                            onChange={(e) =>
                              atualizarWhatsappExtra(
                                index,
                                "numero",
                                e.target.value
                              )
                            }
                            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                          />
                          <div className="flex gap-2">
                            <input
                              type="text"
                              placeholder="Mensagem (opcional)"
                              value={extra.mensagem || ""}
                              onChange={(e) =>
                                atualizarWhatsappExtra(
                                  index,
                                  "mensagem",
                                  e.target.value
                                )
                              }
                              className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                            />
                            <button
                              type="button"
                              onClick={() => removerWhatsappExtra(index)}
                              className="rounded-lg bg-red-50 px-2.5 text-xs font-semibold text-red-600 hover:bg-red-100"
                            >
                              ✕
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Links extras / PDFs */}
                {mostrarLinksNoForm && (
                  <div className="md:col-span-2 rounded-xl border border-indigo-200/80 bg-indigo-50/40 p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-sm font-bold text-slate-800">
                          Links extras / PDFs
                        </h4>
                        <p className="text-xs text-slate-500">
                          Ex: Catálogo em PDF, Editais ou site
                          externo.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={adicionarLinkExtra}
                        className="rounded-lg border border-indigo-200 bg-white px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-50"
                      >
                        + Adicionar link
                      </button>
                    </div>

                    {linksExtras.length > 0 && (
                      <div className="mt-3 space-y-2.5">
                        {linksExtras.map((link, index) => (
                          <div
                            key={index}
                            className="grid grid-cols-1 gap-2 rounded-xl border border-indigo-100 bg-white p-3 md:grid-cols-2"
                          >
                            <input
                              type="text"
                              placeholder="Nome do botão (ex: Catálogo em PDF)"
                              value={link.rotulo}
                              onChange={(e) =>
                                atualizarLinkExtra(
                                  index,
                                  "rotulo",
                                  e.target.value
                                )
                              }
                              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                            />
                            <div className="flex gap-2">
                              <input
                                type="url"
                                placeholder="https://..."
                                value={link.url}
                                onChange={(e) =>
                                  atualizarLinkExtra(
                                    index,
                                    "url",
                                    e.target.value
                                  )
                                }
                                className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                              />
                              <button
                                type="button"
                                onClick={() => removerLinkExtra(index)}
                                className="rounded-lg bg-red-50 px-2.5 text-xs font-semibold text-red-600 hover:bg-red-100"
                              >
                                ✕
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    Instagram
                  </label>
                  <input
                    type="text"
                    value={instagram}
                    onChange={(e) => setInstagram(e.target.value)}
                    placeholder="@sualoja"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:border-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    Horário de funcionamento
                  </label>
                  <input
                    type="text"
                    value={horarioFuncionamento}
                    onChange={(e) => setHorarioFuncionamento(e.target.value)}
                    placeholder="Seg a Sex, 09h às 18h"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:border-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-700">
                    Endereço completo
                  </label>
                  <input
                    type="text"
                    value={endereco}
                    onChange={(e) => setEndereco(e.target.value)}
                    placeholder="Rua, número, bairro, cidade - UF"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:border-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-700">
                    Descrição curta
                  </label>
                  <textarea
                    rows={2}
                    value={descricao}
                    onChange={(e) => setDescricao(e.target.value)}
                    placeholder="Uma frase apresentando sua loja ou serviço"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:border-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-700">
                    Diferenciais da loja (separados por vírgula)
                  </label>
                  <input
                    type="text"
                    value={diferenciais}
                    onChange={(e) => setDiferenciais(e.target.value)}
                    placeholder="Ex: Garantia de 90 dias, Parcelamento em até 12x, Aceitamos seu usado"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:border-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    Logo da loja
                  </label>
                  <div className="mt-1.5 flex items-center gap-3">
                    {logoUrl && (
                      <img
                        src={logoUrl}
                        alt="Prévia da logo"
                        className="h-12 w-12 shrink-0 rounded-xl border border-slate-200 object-cover"
                      />
                    )}
                    <label className="cursor-pointer rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100">
                      {enviandoLogo
                        ? "Enviando..."
                        : logoUrl
                        ? "Trocar imagem"
                        : "Escolher do dispositivo"}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={fazerUploadLogo}
                        disabled={enviandoLogo}
                        className="hidden"
                      />
                    </label>
                    {logoUrl && (
                      <button
                        type="button"
                        onClick={() => setLogoUrl("")}
                        className="text-xs font-medium text-red-600 hover:underline"
                      >
                        Remover
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    Cor principal
                  </label>
                  <div className="mt-1.5 flex items-center gap-3">
                    <input
                      type="color"
                      value={corPrimaria}
                      onChange={(e) => setCorPrimaria(e.target.value)}
                      className="h-10 w-14 cursor-pointer rounded-lg border border-slate-200 bg-white p-1"
                    />
                    <span className="text-xs font-medium text-slate-500">
                      {corPrimaria}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    limparFormularioLoja();
                    setMostrarFormLoja(false);
                  }}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvandoLoja || enviandoLogo}
                  className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
                >
                  {salvandoLoja
                    ? "Salvando..."
                    : editandoLojaId
                    ? "Salvar alterações"
                    : "Cadastrar loja"}
                </button>
              </div>
            </form>
          )}

          {/* Lista de lojas */}
          {!lojaSelecionada && !mostrarFormLoja && (
            <div className="mt-6">
              {carregando ? (
                <p className="py-12 text-center text-sm text-slate-500">
                  Carregando lojas...
                </p>
              ) : lojas.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
                  <p className="text-base font-semibold text-slate-800">
                    Nenhuma loja cadastrada ainda
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    Clique em &quot;+ Nova loja&quot; para criar sua primeira
                    vitrine.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {lojas.map((loja) => (
                    <article
                      key={loja.id}
                      className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:border-slate-300"
                    >
                      <div className="flex items-start gap-4">
                        {loja.logo_url ? (
                          <img
                            src={loja.logo_url}
                            alt={loja.nome}
                            className="h-14 w-14 shrink-0 rounded-2xl border border-slate-200 object-cover"
                          />
                        ) : (
                          <div
                            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-xl font-bold text-white"
                            style={{
                              backgroundColor: loja.cor_primaria || "#0f172a",
                            }}
                          >
                            {loja.nome.charAt(0).toUpperCase()}
                          </div>
                        )}

                        <div className="min-w-0 flex-1">
                          <h3 className="truncate text-base font-bold text-slate-900">
                            {loja.nome}
                          </h3>
                          <p className="truncate text-xs font-medium text-slate-400">
                            /{loja.slug}
                          </p>
                          {loja.descricao && (
                            <p className="mt-1.5 line-clamp-2 text-xs text-slate-600">
                              {loja.descricao}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
                        {loja.slug && (
                          <>
                            <a
                              href={`/${loja.slug}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
                            >
                              Ver vitrine ↗
                            </a>
                            <button
                              type="button"
                              onClick={() => copiarLinkLoja(loja)}
                              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                            >
                              {lojaCopiadaId === loja.id
                                ? "Copiado ✓"
                                : "Copiar link"}
                            </button>
                            <a
                              href={`https://api.qrserver.com/v1/create-qr-code/?size=500x500&data=${encodeURIComponent(
                                `${
                                  typeof window !== "undefined"
                                    ? window.location.origin
                                    : ""
                                }/${loja.slug}`
                              )}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                            >
                              QR Code
                            </a>
                          </>
                        )}

                        <button
                          type="button"
                          onClick={() => abrirEdicaoLoja(loja)}
                          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                        >
                          Editar
                        </button>

                        {(ehAdmin || loja.permite_produtos) && (
                          <button
                            type="button"
                            onClick={() => abrirProdutos(loja)}
                            className="rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
                          >
                            Produtos
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => excluirLoja(loja.id)}
                          className="ml-auto rounded-xl px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50"
                        >
                          Excluir
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Painel de produtos */}
          {lojaSelecionada && (
            <div className="mt-6 space-y-6">
              <form
                onSubmit={salvarProduto}
                className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-slate-900">
                    {editandoProdId
                      ? "Editar produto ou serviço"
                      : "Adicionar produto ou serviço"}
                  </h3>
                  {editandoProdId && (
                    <button
                      type="button"
                      onClick={limparFormularioProduto}
                      className="text-xs font-medium text-slate-500 hover:text-slate-900"
                    >
                      Cancelar edição
                    </button>
                  )}
                </div>

                <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                  <input
                    type="text"
                    required
                    placeholder="Nome do produto *"
                    value={prodNome}
                    onChange={(e) => setProdNome(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:border-slate-400 focus:bg-white focus:outline-none"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Preço à vista (ex: 2.890,00) *"
                    value={prodPreco}
                    onChange={(e) => setProdPreco(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:border-slate-400 focus:bg-white focus:outline-none"
                  />
                  <input
                    type="text"
                    placeholder="Parcelamento (opcional — ex: 12x de R$ 269,90)"
                    value={prodPrecoParcelado}
                    onChange={(e) => setProdPrecoParcelado(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:border-slate-400 focus:bg-white focus:outline-none"
                  />
                  {mostrarCampoCategoria && (
                    <input
                      type="text"
                      placeholder="Categoria (ex: iPhones, Samsung, Acessórios)"
                      value={prodCategoria}
                      onChange={(e) => setProdCategoria(e.target.value)}
                      className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:border-slate-400 focus:bg-white focus:outline-none"
                    />
                  )}
                  {mostrarCampoTamanhos && (
                    <input
                      type="text"
                      placeholder="Tamanhos (opcional — ex: P, M, G ou 38, 40, 42)"
                      value={prodTamanhos}
                      onChange={(e) => setProdTamanhos(e.target.value)}
                      className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:border-slate-400 focus:bg-white focus:outline-none"
                    />
                  )}
                  <textarea
                    rows={3}
                    placeholder="Detalhes do produto (ex: Memória: 128GB, Saúde da bateria: 94%, Garantia: 90 dias)"
                    value={prodDescricao}
                    onChange={(e) => setProdDescricao(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:border-slate-400 focus:bg-white focus:outline-none md:col-span-2"
                  />
                  <div className="md:col-span-2">
                    <label className="mb-1 block text-xs font-medium text-slate-600">
                      Mensagem personalizada no WhatsApp (opcional)
                    </label>
                    <input
                      type="text"
                      placeholder="Deixe vazio para usar a mensagem padrão com nome e preço do produto"
                      value={prodWhatsappMensagem}
                      onChange={(e) => setProdWhatsappMensagem(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:border-slate-400 focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="inline-flex cursor-pointer items-center rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100">
                      {enviandoFotoProd
                        ? "Enviando fotos..."
                        : prodImagensUrls.length >= LIMITE_FOTOS_PRODUTO
                        ? `Limite atingido (${LIMITE_FOTOS_PRODUTO}/${LIMITE_FOTOS_PRODUTO})`
                        : `+ Adicionar fotos (${prodImagensUrls.length}/${LIMITE_FOTOS_PRODUTO})`}
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={fazerUploadFotoProduto}
                        disabled={
                          enviandoFotoProd ||
                          prodImagensUrls.length >= LIMITE_FOTOS_PRODUTO
                        }
                        className="hidden"
                      />
                    </label>

                    {prodImagensUrls.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-3">
                        {prodImagensUrls.map((url, idx) => (
                          <div key={url} className="relative">
                            <img
                              src={url}
                              alt={`Foto ${idx + 1}`}
                              className="h-16 w-16 rounded-xl border border-slate-200 object-cover"
                            />
                            <button
                              type="button"
                              onClick={() => removerFotoProduto(url)}
                              className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-[10px] font-bold text-white shadow-sm hover:bg-red-700"
                              title="Remover foto"
                            >
                              ✕
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-4">
                    <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
                      <input
                        type="checkbox"
                        checked={prodDisponivel}
                        onChange={(e) => setProdDisponivel(e.target.checked)}
                        className="h-4 w-4 rounded border-slate-300 text-slate-900"
                      />
                      Produto disponível para pedido
                    </label>

                    <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
                      <input
                        type="checkbox"
                        checked={prodDestaque}
                        onChange={(e) => setProdDestaque(e.target.checked)}
                        className="h-4 w-4 rounded border-slate-300 text-amber-500"
                      />
                      Destacar no topo do catálogo
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={salvandoProduto || enviandoFotoProd}
                    className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
                  >
                    {salvandoProduto
                      ? "Salvando..."
                      : editandoProdId
                      ? "Salvar alterações"
                      : "+ Adicionar produto"}
                  </button>
                </div>
              </form>

              <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
                <h3 className="text-base font-bold text-slate-900">
                  Produtos cadastrados ({produtos.length}
                  {!ehAdmin ? `/${lojaSelecionada.limite_produtos ?? 50}` : ""})
                </h3>

                {carregandoProdutos ? (
                  <p className="py-8 text-center text-sm text-slate-500">
                    Carregando produtos...
                  </p>
                ) : produtos.length === 0 ? (
                  <p className="py-8 text-center text-sm text-slate-500">
                    Nenhum produto cadastrado nesta loja.
                  </p>
                ) : (
                  <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                    {produtos.map((produto) => {
                      const disponivel = produto.disponivel ?? true;
                      const fotoPrincipal =
                        produto.imagens_urls?.[0] || produto.imagem_url;
                      return (
                        <article
                          key={produto.id}
                          className={`flex gap-3.5 rounded-xl border p-3.5 transition ${
                            disponivel
                              ? "border-slate-200/80 bg-white"
                              : "border-slate-200 bg-slate-50 opacity-75"
                          }`}
                        >
                          {fotoPrincipal ? (
                            <img
                              src={fotoPrincipal}
                              alt={produto.nome}
                              className={`h-20 w-20 shrink-0 rounded-xl object-cover ${
                                !disponivel ? "grayscale" : ""
                              }`}
                            />
                          ) : (
                            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-[11px] font-medium text-slate-400">
                              Sem foto
                            </div>
                          )}

                          <div className="flex flex-1 flex-col justify-between">
                            <div>
                              <div className="flex items-start justify-between gap-2">
                                <h4 className="text-sm font-bold text-slate-900">
                                  {produto.destaque ? "★ " : ""}
                                  {produto.nome}
                                </h4>
                                <span
                                  className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                    disponivel
                                      ? "bg-emerald-50 text-emerald-700"
                                      : "bg-amber-50 text-amber-700"
                                  }`}
                                >
                                  {disponivel ? "Disponível" : "Indisponível"}
                                </span>
                              </div>
                              {(produto.categoria || produto.tamanhos) && (
                                <p className="mt-0.5 text-[11px] font-medium text-indigo-600">
                                  {[
                                    produto.categoria,
                                    produto.tamanhos
                                      ? `Tam: ${produto.tamanhos}`
                                      : null,
                                  ]
                                    .filter(Boolean)
                                    .join(" · ")}
                                </p>
                              )}
                              {produto.descricao && (
                                <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">
                                  {produto.descricao}
                                </p>
                              )}
                            </div>

                            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <span className="text-sm font-bold text-slate-900">
                                  {formatarPreco(Number(produto.preco))}
                                </span>
                                {produto.preco_parcelado && (
                                  <p className="text-[11px] font-medium text-slate-500">
                                    ou {produto.preco_parcelado}
                                  </p>
                                )}
                              </div>

                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    alternarDisponibilidadeProduto(produto)
                                  }
                                  className="rounded-lg px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                                >
                                  {disponivel ? "Marcar esgotado" : "Ativar"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => abrirEdicaoProduto(produto)}
                                  className="rounded-lg px-2 py-1 text-xs font-semibold text-indigo-600 hover:bg-indigo-50"
                                >
                                  Editar
                                </button>
                                <button
                                  type="button"
                                  onClick={() => excluirProduto(produto.id)}
                                  className="rounded-lg px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"
                                >
                                  Excluir
                                </button>
                              </div>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}