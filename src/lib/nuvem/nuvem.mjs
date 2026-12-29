// Código de acesso (JAMESYSTEM): dados na nuvem sem login. Modelo comum: templates/codigo-acesso do standards.
//  - Do código saem duas chaves: uma identifica o cofre no banco, a outra criptografa os dados AQUI, no navegador.
//  - O código nunca é enviado. O banco guarda só conteúdo criptografado. Perdeu o código, ninguém recupera.
//  - O prefixo do app entra na conta: o mesmo código em dois apps abre cofres diferentes, que não se leem.
// Cada registro é { d: dados, em: quando mudou }. Registro com em = 0 já existia antes do código (idade desconhecida).

const ALFABETO = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"; // sem I, L, O, U
const enc = new TextEncoder(), dec = new TextDecoder();
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const paraB64 = (b) => { let s = ""; for (const x of new Uint8Array(b)) s += String.fromCharCode(x); return btoa(s); };
const deB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const tem = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

const verificador = (s) => ALFABETO[[...s].reduce((n, c, i) => (n + (2 * i + 1) * ALFABETO.indexOf(c)) % 32, 7)];
const formatar = (s) => s.match(/.{5}/g).join("-");
export function novoCodigo() {
  const s = [...crypto.getRandomValues(new Uint8Array(24))].map((b) => ALFABETO[b & 31]).join("");
  return formatar(s + verificador(s));
}
// Aceita minúsculas, espaços e trocas comuns (O por 0, I ou L por 1). Devolve null se estiver errado.
export function normalizarCodigo(texto) {
  const s = String(texto ?? "").toUpperCase().replace(/[\s-]/g, "").replace(/O/g, "0").replace(/[IL]/g, "1");
  if (s.length !== 25 || [...s].some((c) => !ALFABETO.includes(c)) || verificador(s.slice(0, 24)) !== s[24]) return null;
  return formatar(s);
}

// Texto que não muda com a ordem dos campos: o mesmo conteúdo dá sempre a mesma marca
export const estavel = (x) => JSON.stringify(x, (_, v) =>
  v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, v[k]])) : v);

const ERROS = {
  codigo_nao_encontrado: "Esse código não existe na nuvem deste app. Confira se copiou inteiro.",
  limite_de_cofres: "A nuvem atingiu o limite de códigos novos por hoje. Tente amanhã; seus dados continuam neste navegador.",
  limite_de_itens: "Este código chegou ao limite de registros na nuvem.",
};
export const conectarBanco = ({ url, chavePublica, prefixo }) => async (funcao, corpo) => {
  let r;
  try {
    r = await fetch(`${url}/rest/v1/rpc/${prefixo}_${funcao}`, {
      method: "POST", headers: { apikey: chavePublica, "Content-Type": "application/json" }, body: JSON.stringify(corpo),
      signal: AbortSignal.timeout(20000),
    });
  } catch { throw Object.assign(new Error("Sem conexão com a nuvem. Vou tentar de novo sozinho."), { passageiro: true }); }
  if (r.ok) return r.status === 204 ? null : r.json();
  const e = await r.json().catch(() => ({}));
  const conhecido = ERROS[e.message];
  throw Object.assign(new Error(conhecido || "A nuvem não respondeu direito. Vou tentar de novo sozinho."), { codigo: e.message, passageiro: !conhecido });
};

export async function abrirNuvem(codigo, prefixo, chamar, { vazio = () => false } = {}) {
  const base = await crypto.subtle.importKey("raw", enc.encode(codigo.replace(/-/g, "")), "HKDF", false, ["deriveBits", "deriveKey"]);
  const como = (info) => ({ name: "HKDF", hash: "SHA-256", salt: enc.encode(`${prefixo}/v1`), info: enc.encode(info) });
  const acesso = hex(await crypto.subtle.deriveBits(como("acesso"), base, 256));
  const chave = await crypto.subtle.deriveKey(como("dados"), base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  const nomes = await crypto.subtle.deriveKey(como("nomes"), base, { name: "HMAC", hash: "SHA-256", length: 256 }, false, ["sign"]);

  const ids = new Map();
  const idDe = async (n) => { if (!ids.has(n)) ids.set(n, hex(await crypto.subtle.sign("HMAC", nomes, enc.encode(n))).slice(0, 32)); return ids.get(n); };
  const marcas = new WeakMap();
  const marcaDe = async (reg) => {
    if (!marcas.has(reg)) marcas.set(reg, hex(await crypto.subtle.digest("SHA-256", enc.encode(estavel(reg.d)))).slice(0, 24));
    return marcas.get(reg);
  };
  const fechar = async (id, x) => {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const c = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: enc.encode(id) }, chave, enc.encode(JSON.stringify(x)));
    return `1.${paraB64(iv)}.${paraB64(c)}`;
  };
  const abrir = async (id, texto) => {
    const [v, iv, c] = texto.split(".");
    if (v !== "1") throw new Error("versão desconhecida");
    return JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: deB64(iv), additionalData: enc.encode(id) }, chave, deB64(c))));
  };
  // Mudou nos dois lugares: vazio nunca vence preenchido; senão vale o mais novo; empate vai para a nuvem
  const nuvemVence = (local, remoto) => vazio(local.d) !== vazio(remoto.d) ? vazio(local.d) : (remoto.em || 0) >= (local.em || 0);

  // estado: { desde, itens: { nome: { rev, marca } } }, o que este navegador sabe da nuvem.
  // Não altera os objetos recebidos. Devolve o que deve ficar no navegador.
  async function sincronizar(estado, locais, excluidos = {}) {
    let desde = estado?.desde || 0;
    const itens = structuredClone(estado?.itens || {}), proc = { ...locais };
    const trazidos = new Set(), removidos = new Set(), conflitos = [];
    let ilegiveis = 0;
    // Sumiu daqui sem ter sido excluído pela pessoa: baixa de novo em vez de apagar da nuvem
    for (const n of Object.keys(itens)) if (!tem(proc, n) && !excluidos[n]) { delete itens[n]; desde = 0; }

    for (let volta = 0; volta < 2000; volta++) {
      const envio = [], quem = new Map();
      let tamanho = 0;
      const cabe = () => envio.length < 100 && tamanho < 800000;
      for (const [n, reg] of Object.entries(proc)) {
        const id = await idDe(n), marca = await marcaDe(reg);
        quem.set(id, { n, marca });
        if (marca !== itens[n]?.marca && cabe()) { const dados = await fechar(id, { numero: n, registro: reg }); tamanho += dados.length; envio.push({ id, base: itens[n]?.rev || 0, dados }); }
      }
      for (const n of Object.keys(itens)) if (!tem(proc, n)) {
        const id = await idDe(n);
        quem.set(id, { n, marca: "excluido" });
        if (itens[n].marca !== "excluido" && cabe()) envio.push({ id, base: itens[n].rev, dados: null });
      }
      const cheio = !cabe();
      const r = await chamar("sincronizar", { p_acesso: acesso, p_desde: desde, p_itens: envio });
      let maior = desde;
      for (const [id, rev] of Object.entries(r.gravados)) { const { n, marca } = quem.get(id); itens[n] = { rev, marca }; maior = Math.max(maior, rev); }
      for (const m of r.mudancas) {
        const conhecido = quem.get(m.id)?.n;
        if (m.dados === null) {
          if (conhecido === undefined) continue;
          if (tem(proc, conhecido)) {
            const local = proc[conhecido], antes = itens[conhecido];
            const mudouAqui = await marcaDe(local) !== antes?.marca;
            if (mudouAqui && (antes || local.em)) { itens[conhecido] = { rev: m.rev, marca: null }; continue; } // editado aqui: a edição vence
            if (mudouAqui) conflitos.push({ nome: conhecido, registro: local });
            delete proc[conhecido]; removidos.add(conhecido); trazidos.delete(conhecido);
          }
          itens[conhecido] = { rev: m.rev, marca: "excluido" };
          continue;
        }
        let x;
        try { x = await abrir(m.id, m.dados); if (!x?.registro || x.registro.d == null || await idDe(x.numero) !== m.id) throw new Error("conteúdo inválido"); }
        catch { ilegiveis++; continue; }
        const { numero: n, registro } = x, marca = await marcaDe(registro);
        const local = tem(proc, n) ? proc[n] : null;
        if (!local) {
          if (excluidos[n] && (registro.em || 0) <= excluidos[n]) { itens[n] = { rev: m.rev, marca: null }; continue; } // exclusão daqui ainda não enviada
        } else {
          const marcaLocal = await marcaDe(local);
          if (marcaLocal === marca) { itens[n] = { rev: m.rev, marca }; continue; }
          if (marcaLocal !== itens[n]?.marca) {
            if (!nuvemVence(local, registro)) { conflitos.push({ nome: n, registro }); itens[n] = { rev: m.rev, marca: null }; continue; }
            if (!vazio(local.d)) conflitos.push({ nome: n, registro: local });
          }
        }
        proc[n] = registro; itens[n] = { rev: m.rev, marca }; trazidos.add(n); removidos.delete(n);
      }
      desde = r.continua ? r.mudancas.at(-1).rev : Math.max(maior, ...r.mudancas.map((m) => m.rev));
      if (!(r.continua || r.conflitos.length || cheio || Object.values(itens).some((i) => i.marca === null))) break;
    }
    return { estado: { desde, itens }, registros: proc, trazidos: [...trazidos], removidos: [...removidos], conflitos, ilegiveis };
  }
  return { criar: () => chamar("criar", { p_acesso: acesso }), apagar: () => chamar("apagar", { p_acesso: acesso }), sincronizar };
}
