// ============================================================================
// K-HEALTH | NUVEM (Supabase): login + sincronização entre aparelhos
//
// Tabela public.kh_state, uma linha por usuário, protegida por RLS
// (cada conta só lê e grava a própria linha):
//   state  -> dia a dia (refeições, treinos, protocolo marcado...). O app grava.
//   health -> protocolo, exames, médica, metas, bioimpedância. O app só lê.
//
// A chave abaixo é a chave PUBLICÁVEL do projeto: pode ficar no código.
// Sem login ela não lê nada (RLS + anon sem permissão na tabela).
// ============================================================================

window.AG_CLOUD = (function () {
  const SUPABASE_URL = "https://ngvjjmqknxtxnctutjdz.supabase.co";
  const SUPABASE_KEY = "sb_publishable_vJHGP-pM10iWsCIHUG_NQA_oUzNtVpC";

  const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, storageKey: "kh_auth" }
  });

  let user = null;
  let pendingState = null;
  let saveTimer = null;
  let saving = false;
  let lastRemoteAt = null;
  let statusListener = () => {};

  function setStatus(s) { statusListener(s); }

  async function init() {
    const { data } = await sb.auth.getSession();
    user = data.session ? data.session.user : null;
    return user;
  }

  async function signIn(email, password) {
    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    if (error) throw error;
    user = data.user;
    return user;
  }

  async function signUp(email, password) {
    const { data, error } = await sb.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: location.origin + location.pathname }
    });
    if (error) throw error;
    user = data.session ? data.user : null;
    return { user, needsConfirmation: !data.session };
  }

  async function signOut() {
    await flush();
    await sb.auth.signOut();
    user = null;
  }

  async function fetchDoc() {
    const { data, error } = await sb.from("kh_state").select("state, health, updated_at").maybeSingle();
    if (error) throw error;
    if (data) lastRemoteAt = data.updated_at;
    return data; // null na primeira vez
  }

  // Grava só a coluna "state" (nunca "health"), agrupando alterações rápidas.
  function queueSave(state) {
    if (!user) return;
    pendingState = state;
    setStatus("saving");
    clearTimeout(saveTimer);
    saveTimer = setTimeout(flush, 700);
  }

  async function flush() {
    clearTimeout(saveTimer);
    if (!user || !pendingState || saving) return;
    const snapshot = JSON.parse(JSON.stringify(pendingState));
    pendingState = null;
    saving = true;
    const { data, error } = await sb
      .from("kh_state")
      .upsert({ user_id: user.id, state: snapshot }, { onConflict: "user_id" })
      .select("updated_at")
      .single();
    saving = false;
    if (error) {
      console.error("K-Health: falha ao salvar na nuvem", error);
      if (!pendingState) pendingState = snapshot;
      setStatus(navigator.onLine ? "error" : "offline");
      saveTimer = setTimeout(flush, 5000);
      return;
    }
    lastRemoteAt = data.updated_at;
    if (pendingState) saveTimer = setTimeout(flush, 300);
    else setStatus("saved");
  }

  // Outro aparelho salvou algo mais novo?
  async function fetchIfNewer() {
    if (!user || pendingState || saving) return null;
    const { data, error } = await sb.from("kh_state").select("state, health, updated_at").maybeSingle();
    if (error || !data) return null;
    if (lastRemoteAt && data.updated_at <= lastRemoteAt) return null;
    lastRemoteAt = data.updated_at;
    return data;
  }

  function applyHealth(health) {
    if (health && typeof health === "object") Object.assign(window.AG_DATA, health);
  }

  window.addEventListener("online", () => { if (pendingState) flush(); });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flush();
  });

  return {
    init,
    signIn,
    signUp,
    signOut,
    fetchDoc,
    queueSave,
    flush,
    fetchIfNewer,
    applyHealth,
    hasPending: () => !!pendingState || saving,
    getUser: () => user,
    onStatus: (fn) => { statusListener = fn; }
  };
})();
