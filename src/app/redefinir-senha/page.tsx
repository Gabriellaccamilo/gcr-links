"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export default function RedefinirSenha() {
  const [senha, setSenha] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [erro, setErro] = useState("");
  const [verificando, setVerificando] = useState(true);
  const [sessaoValida, setSessaoValida] = useState(false);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    let ativo = true;

    async function validarLink() {
      // 1. Fluxo PKCE (?code=... na URL)
      const params = new URLSearchParams(window.location.search);
      const code = params.get("code");

      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (!error && ativo) {
          setSessaoValida(true);
          setVerificando(false);
          // Limpa o ?code= da barra de endereço
          window.history.replaceState({}, document.title, window.location.pathname);
          return;
        }
      }

      // 2. Fluxo implícito (#access_token=... no hash da URL)
      const hash = window.location.hash.substring(1);
      if (hash) {
        const hashParams = new URLSearchParams(hash);
        const access_token = hashParams.get("access_token");
        const refresh_token = hashParams.get("refresh_token");

        if (access_token && refresh_token) {
          const { error } = await supabase.auth.setSession({
            access_token,
            refresh_token,
          });
          if (!error && ativo) {
            setSessaoValida(true);
            setVerificando(false);
            window.history.replaceState({}, document.title, window.location.pathname);
            return;
          }
        }
      }

      // 3. Caso o Supabase já tenha processado a sessão sozinho
      const { data } = await supabase.auth.getSession();
      if (ativo) {
        if (data.session) {
          setSessaoValida(true);
        } else {
          setSessaoValida(false);
          setErro(
            "Link inválido ou expirado. Solicite um novo link na tela de login."
          );
        }
        setVerificando(false);
      }
    }

    validarLink();

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if ((event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") && session && ativo) {
        setSessaoValida(true);
        setErro("");
        setVerificando(false);
      }
    });

    return () => {
      ativo = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  async function atualizarSenha(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    setMensagem("");

    if (senha.length < 6) {
      setErro("A senha precisa ter pelo menos 6 caracteres.");
      return;
    }

    setSalvando(true);
    const { error } = await supabase.auth.updateUser({ password: senha });
    setSalvando(false);

    if (error) {
      setErro(error.message);
      return;
    }

    setMensagem("Senha atualizada! Redirecionando para o login...");
    setTimeout(() => {
      window.location.href = "/login";
    }, 2000);
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-100 p-6">
      <form
        onSubmit={atualizarSenha}
        className="w-full max-w-md rounded-xl bg-white p-8 shadow-sm"
      >
        <h1 className="text-2xl font-bold text-gray-900">Redefinir senha</h1>

        {verificando ? (
          <p className="mt-4 text-sm text-gray-500">Validando link...</p>
        ) : (
          <>
            <p className="mt-2 text-gray-600">Digite sua nova senha.</p>

            <input
              type="password"
              placeholder="Nova senha"
              value={senha}
              disabled={!sessaoValida || salvando}
              onChange={(e) => setSenha(e.target.value)}
              className="mt-6 w-full rounded-lg border border-gray-300 p-3 text-gray-900 disabled:bg-gray-100"
            />

            {erro && <p className="mt-3 text-sm text-red-600">{erro}</p>}

            {mensagem && (
              <p className="mt-3 text-sm text-green-600">{mensagem}</p>
            )}

            <button
              type="submit"
              disabled={!sessaoValida || salvando}
              className="mt-5 w-full rounded-lg bg-gray-900 p-3 text-white hover:bg-gray-700 disabled:opacity-50"
            >
              {salvando ? "Atualizando..." : "Atualizar senha"}
            </button>

            {!sessaoValida && (
              <a
                href="/login"
                className="mt-4 block text-center text-sm font-medium text-gray-700 underline"
              >
                Voltar para o login
              </a>
            )}
          </>
        )}
      </form>
    </main>
  );
}