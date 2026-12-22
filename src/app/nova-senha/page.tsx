"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { NOME_PLATAFORMA } from "@/lib/marca";

const ADMIN_ID = "03d30a02-b870-4623-8a64-5c9b0528ddad";

export default function NovaSenhaPage() {
  const [novaSenha, setNovaSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [verificandoLink, setVerificandoLink] = useState(true);
  const [sessaoValida, setSessaoValida] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");
  const [email, setEmail] = useState("");
  const [aviso, setAviso] = useState("");

  useEffect(() => {
    // Escuta o evento disparado quando o cliente chega pelo link do e-mail
    const { data: listener } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (
          event === "PASSWORD_RECOVERY" ||
          event === "SIGNED_IN" ||
          session
        ) {
          setSessaoValida(true);
          setVerificandoLink(false);
        }
      }
    );

    // Verifica também se já existe sessão ativa ao abrir a página
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        setSessaoValida(true);
      }
      setVerificandoLink(false);
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  async function salvarSenha(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    setSucesso("");

    if (novaSenha.length < 6) {
      setErro("A senha deve ter pelo menos 6 caracteres.");
      return;
    }

    if (novaSenha !== confirmarSenha) {
      setErro("As senhas não coincidem.");
      return;
    }

    setSalvando(true);

    const { data, error } = await supabase.auth.updateUser({
      password: novaSenha,
    });

    if (error) {
      setErro("Erro ao definir a senha: " + error.message);
      setSalvando(false);
      return;
    }

    setSucesso("Senha definida com sucesso! Redirecionando para o painel...");

    setTimeout(() => {
      if (data.user?.id === ADMIN_ID) {
        window.location.href = "/admin";
      } else {
        window.location.href = "/";
      }
    }, 1500);
  }

  async function enviarLink(e: React.FormEvent) {
  e.preventDefault();
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: `${window.location.origin}/redefinir-senha`,
  });
  setAviso(
    error
      ? "Não foi possível enviar agora. Tente novamente em alguns minutos."
      : "Se esse e-mail tiver cadastro, você vai receber um link."
  );
}

  if (verificandoLink) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-100 p-6">
        <p className="text-gray-600">Validando seu link de acesso...</p>
      </main>
    );
  }

  if (!sessaoValida) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-100 px-4">
      <form onSubmit={enviarLink} className="w-full max-w-md rounded-2xl bg-white p-8 shadow-sm">
        <h1 className="text-xl font-bold text-gray-900">Receber link de senha</h1>
        <input
          type="email"
          required
          placeholder="seu@email.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mt-4 w-full rounded-lg border border-gray-300 p-3 text-gray-900"
        />
        {aviso && <p className="mt-3 text-sm text-gray-600">{aviso}</p>}
        <button type="submit" className="mt-4 w-full rounded-lg bg-gray-900 p-3 text-white">
          Enviar link
        </button>
        <a href="/login" className="mt-4 block text-center text-sm text-gray-600 underline">
          Voltar para o login
        </a>
      </form>
    </main>
  );
}

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-100 px-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-sm">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900">
            Definir nova senha
          </h1>
          <p className="mt-2 text-sm text-gray-600">
            Crie uma senha para acessar o seu painel de vitrine.
          </p>
        </div>

        <form onSubmit={salvarSenha} className="mt-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">
              Nova senha *
            </label>
            <input
              type="password"
              required
              minLength={6}
              placeholder="Mínimo de 6 caracteres"
              value={novaSenha}
              onChange={(e) => setNovaSenha(e.target.value)}
              className="mt-1 w-full rounded-lg border border-gray-300 bg-white p-3 text-gray-900 focus:border-gray-900 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">
              Confirmar nova senha *
            </label>
            <input
              type="password"
              required
              minLength={6}
              placeholder="Digite a senha novamente"
              value={confirmarSenha}
              onChange={(e) => setConfirmarSenha(e.target.value)}
              className="mt-1 w-full rounded-lg border border-gray-300 bg-white p-3 text-gray-900 focus:border-gray-900 focus:outline-none"
            />
          </div>

          {erro && (
            <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {erro}
            </p>
          )}

          {sucesso && (
            <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
              {sucesso}
            </p>
          )}

          <button
            type="submit"
            disabled={salvando || Boolean(sucesso)}
            className="w-full rounded-lg bg-gray-900 py-3 font-semibold text-white transition hover:bg-gray-700 disabled:opacity-50"
          >
            {salvando ? "Salvando..." : "Salvar senha e entrar"}
          </button>
        </form>
      </div>
    </main>
  );
}