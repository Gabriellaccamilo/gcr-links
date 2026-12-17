"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { NOME_PLATAFORMA, SLOGAN_PLATAFORMA } from "@/lib/marca";

const ADMIN_ID = "03d30a02-b870-4623-8a64-5c9b0528ddad";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [modoRecuperacao, setModoRecuperacao] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");

  async function fazerLogin(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    setMensagem("");
    setCarregando(true);

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      setErro("E-mail ou senha inválidos.");
      setCarregando(false);
      return;
    }

    if (data.user?.id === ADMIN_ID) {
      window.location.href = "/admin";
    } else {
      window.location.href = "/";
    }
  }

  async function enviarLinkSenha(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    setMensagem("");
    setCarregando(true);

    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/nova-senha`,
    });

    if (error) {
      setErro("Não foi possível enviar o e-mail: " + error.message);
    } else {
      setMensagem(
        "Se este e-mail estiver cadastrado, enviamos um link para você criar ou redefinir sua senha."
      );
    }

    setCarregando(false);
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-slate-200/80 bg-white p-8 shadow-sm">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 text-lg font-bold text-white shadow-sm">
            {NOME_PLATAFORMA.charAt(0).toUpperCase()}
          </div>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
            {NOME_PLATAFORMA}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {modoRecuperacao
              ? "Digite seu e-mail para criar ou redefinir sua senha"
              : SLOGAN_PLATAFORMA}
          </p>
        </div>

        <form
          onSubmit={modoRecuperacao ? enviarLinkSenha : fazerLogin}
          className="mt-8 space-y-4"
        >
          <div>
            <label className="block text-sm font-medium text-slate-700">
              E-mail
            </label>
            <input
              type="email"
              required
              placeholder="seu@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 transition focus:border-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10"
            />
          </div>

          {!modoRecuperacao && (
            <div>
              <label className="block text-sm font-medium text-slate-700">
                Senha
              </label>
              <input
                type="password"
                required
                placeholder="Sua senha"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 transition focus:border-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10"
              />
            </div>
          )}

          {erro && (
            <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {erro}
            </p>
          )}

          {mensagem && (
            <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
              {mensagem}
            </p>
          )}

          <button
            type="submit"
            disabled={carregando}
            className="w-full rounded-xl bg-slate-900 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
          >
            {carregando
              ? "Aguarde..."
              : modoRecuperacao
              ? "Enviar link para criar/redefinir senha"
              : "Entrar"}
          </button>
        </form>

        <div className="mt-6 text-center">
          <button
            type="button"
            onClick={() => {
              setModoRecuperacao(!modoRecuperacao);
              setErro("");
              setMensagem("");
            }}
            className="text-sm font-medium text-slate-600 transition hover:text-slate-900 hover:underline"
          >
            {modoRecuperacao
              ? "Voltar para o login"
              : "Primeiro acesso ou esqueci minha senha"}
          </button>
        </div>
      </div>
    </main>
  );
}