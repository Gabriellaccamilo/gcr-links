
"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";

export default function RedefinirSenha() {
  const [senha, setSenha] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [erro, setErro] = useState("");

  async function atualizarSenha() {
    setErro("");
    setMensagem("");

    if (senha.length < 6) {
      setErro("A senha precisa ter pelo menos 6 caracteres.");
      return;
    }

    const { error } = await supabase.auth.updateUser({
      password: senha,
    });

    if (error) {
      setErro(error.message);
      return;
    }

    setMensagem("Senha atualizada! Você já pode fazer login.");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-100 p-6">
      <div className="w-full max-w-md rounded-xl bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-gray-900">
          Redefinir senha
        </h1>

        <p className="mt-2 text-gray-600">
          Digite sua nova senha.
        </p>

        <input
          type="password"
          placeholder="Nova senha"
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          className="mt-6 w-full rounded-lg border border-gray-300 p-3 text-gray-900"
        />

        {erro && (
          <p className="mt-3 text-sm text-red-600">{erro}</p>
        )}

        {mensagem && (
          <p className="mt-3 text-sm text-green-600">{mensagem}</p>
        )}

        <button
          onClick={atualizarSenha}
          className="mt-5 w-full rounded-lg bg-gray-900 p-3 text-white hover:bg-gray-700"
        >
          Atualizar senha
        </button>
      </div>
    </main>
  );
}
