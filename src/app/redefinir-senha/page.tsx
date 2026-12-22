"use client";

import { useEffect, useState } from "react";
import { supabase, urlInicial } from "@/lib/supabase";

export default function RedefinirSenha() {
  const [senha, setSenha] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [erro, setErro] = useState("");
  const [verificando, setVerificando] = useState(true);
  const [sessaoValida, setSessaoValida] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [emailConta, setEmailConta] = useState(""); // dentro do componente


  useEffect(() => {
  async function validarLink() {
    // lê somente o que veio no link
    const p = new URLSearchParams(new URL(urlInicial).hash.slice(1));
    const access_token = p.get("access_token");
    const refresh_token = p.get("refresh_token");

    if (p.get("type") === "recovery" && access_token && refresh_token) {
      const { data, error } = await supabase.auth.setSession({
        access_token,
        refresh_token,
      });
      if (!error && data.user) {
        setEmailConta(data.user.email ?? "");
        setSessaoValida(true);
        setVerificando(false);
        return;
      }
    }

    setErro("Link inválido ou expirado. Solicite um novo link.");
    setVerificando(false);
  }

  validarLink();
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
            <p className="mt-2 text-gray-600">Nova senha para <strong>{emailConta}</strong></p>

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