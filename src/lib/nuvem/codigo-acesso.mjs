// Tela e controle do código de acesso (JAMESYSTEM). Modelo comum: templates/codigo-acesso do standards.
// O app informa como ler e aplicar os próprios dados; aqui ficam a janela "Salvar na nuvem", o convite, o envio
// automático, a falta de internet, os conflitos e a saída. Tudo salvo no navegador com a chave do app.
import { abrirNuvem, conectarBanco, estavel, normalizarCodigo, novoCodigo } from "./nuvem.mjs";

// Resumo curto e rápido, só para perceber que o dado mudou
function resumo(d) {
  const t = estavel(d); let h = 5381;
  for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0;
  return `${t.length}.${h}`;
}

const CSS = `
.ca-janela{margin:auto;width:min(600px,calc(100vw - 28px));max-height:min(90vh,860px);overflow:auto;padding:22px;border:1px solid #c9d1cc;border-radius:10px;background:#fff;color:#1c2420;font-size:16px;line-height:1.5;box-shadow:0 16px 48px #0004}
.ca-janela [hidden],.ca-convite[hidden]{display:none!important}
.ca-janela::backdrop{background:#0b1f1b99}
.ca-janela h2{margin:0 0 10px;font-size:1.3rem;font-weight:700;line-height:1.2}
.ca-janela p{margin:0 0 12px}
.ca-janela ol,.ca-janela ul{margin:0 0 14px;padding-left:22px}
.ca-janela ol{list-style:decimal}.ca-janela ul{list-style:disc}
.ca-janela li{margin:0 0 7px}
.ca-botoes{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0 0}
.ca-botao{min-height:44px;padding:8px 14px;border:1px solid var(--ca-cor);border-radius:6px;background:#fff;color:var(--ca-cor);font:inherit;font-weight:600;cursor:pointer}
.ca-botao.ca-forte{background:var(--ca-cor);color:#fff}
.ca-botao.ca-perigo{border-color:#b3261e;color:#b3261e}
.ca-botao:disabled{opacity:.6;cursor:default}
.ca-janela :focus-visible,.ca-convite :focus-visible{outline:3px solid #b8741f;outline-offset:2px}
.ca-form{margin-top:18px;padding-top:14px;border-top:1px solid #d9e0dc}
.ca-form label{display:block;margin-bottom:6px;font-weight:600}
.ca-form div{display:flex;flex-wrap:wrap;gap:8px}
.ca-form input{flex:1 1 280px;min-width:0;min-height:44px;padding:6px 10px;border:1px solid #8b9791;border-radius:6px;background:#fff;color:inherit;font:16px ui-monospace,Consolas,monospace;text-transform:uppercase}
.ca-form input::placeholder{color:#66716c}
.ca-codigo{display:block;margin:12px 0 0;padding:14px 10px;border:2px solid var(--ca-cor);border-radius:6px;font:600 clamp(.9rem,3.9vw,1.12rem)/1.5 ui-monospace,Consolas,monospace;text-align:center;overflow-wrap:anywhere;user-select:all}
.ca-guarde{padding:10px 12px;border-radius:6px;background:#fff1cf;color:#4a3100}
.ca-novo .ca-codigo{padding:22px 10px;border:0;background:var(--ca-cor);color:#fff;font-weight:700;font-size:clamp(1.05rem,5vw,1.6rem);letter-spacing:.02em}
.ca-novo .ca-guarde{padding:14px 16px;border:2px solid #d9922b}
.ca-novo .ca-guarde>b{display:block;margin-bottom:4px;font-size:1.15rem;line-height:1.3}
.ca-novo .ca-check{padding:8px 14px;border:2px solid #d9922b;border-radius:6px;margin-top:14px;font-weight:600}
.ca-novo [data-ca="copiar"],.ca-novo [data-ca="baixar"],.ca-novo [data-ca="enviar"]{flex:1 1 150px;min-height:50px}
.ca-check{display:flex;gap:8px;align-items:center;min-height:44px;margin-top:6px;cursor:pointer}
.ca-check input{flex:none;width:22px;height:22px}
.ca-aviso{margin:14px 0 0!important;padding:10px 12px;border-radius:6px;background:#e8f1ed}
.ca-aviso.ca-erro{background:#fdeceb;color:#8f1c15}
.ca-janela summary{min-height:44px;padding:10px 0;cursor:pointer;font-weight:600;color:var(--ca-cor)}
.ca-convite{padding:14px 16px;border-left:5px solid #d9922b;border-radius:6px;background:#fff;color:#1c2420;font-size:16px;line-height:1.5;box-shadow:0 1px 4px #0003}
.ca-convite p{margin:0}
.ca-pular{margin:18px 0 0!important;padding-top:14px;border-top:1px solid #d9e0dc;color:#4d5953;font-size:.95rem}
.ca-cuidado{margin:14px 0 0!important}
.ca-janela h2:focus{outline:none}
.ca-marca{display:none}
.ca-entrada{width:100vw;max-width:100vw;height:100vh;height:100dvh;max-height:100dvh;margin:0;padding:max(24px,env(safe-area-inset-top)) 20px max(24px,env(safe-area-inset-bottom));border:0;border-radius:0;box-shadow:none}
.ca-entrada>*{max-width:460px;margin-left:auto!important;margin-right:auto!important}
.ca-entrada .ca-marca{display:flex;align-items:center;gap:12px;margin-bottom:26px;color:var(--ca-cor);font-size:1.15rem;font-weight:600}
.ca-entrada h2{font-size:1.7rem}
.ca-entrada [data-ca="criar"],.ca-entrada [data-ca="fechar"]{width:100%;min-height:50px}
.ca-entrada [data-ca="passos"],.ca-entrada [data-ca="copia"]{display:none!important}
@media(min-width:700px) and (min-height:760px){.ca-entrada{padding-top:11vh}}
.ca-toque{position:fixed;left:50%;bottom:20px;z-index:60;transform:translateX(-50%);max-width:calc(100vw - 32px);padding:10px 16px;border-radius:8px;background:#1c2420;color:#fff;font-size:15px}
@media print{.ca-convite,.ca-toque{display:none}}
`;
const HTML = (a) => `
<p class="ca-marca">${a.entrada?.logo ? `<img src="${a.entrada.logo}" width="52" height="52" alt="">` : ""}<span>${a.nomeApp}</span></p>
<h2 id="ca-titulo" data-ca="titulo" tabindex="-1">Salvar na nuvem</h2>
<div data-ca="desligada">
  <div data-ca="opcoes-salvar">
  <p><b>Não precisa de cadastro, e-mail nem senha.</b> Salve na nuvem para abrir ${a.oQue} em qualquer celular ou computador.</p>
  <ol data-ca="passos"><li><b>No primeiro aparelho:</b> salve na nuvem e guarde o código.</li>
  <li><b>Nos outros:</b> abra este site, clique em <b>Salvar na nuvem</b> e digite o mesmo código.</li>
  <li><b>Pronto:</b> o que você mudar em um aparece no outro.</li></ol>
  <button type="button" class="ca-botao ca-forte" data-ca="criar">Salvar na nuvem</button>
  <p class="ca-guarde ca-cuidado"><b>Não perca o código.</b> Ele não tem recuperação.</p>
  </div>
  <form class="ca-form" data-ca="form"><p>Acesse seus dados salvos na nuvem usando seu código de acesso. Não precisa de e-mail nem senha.</p><label for="ca-digitado">Código de acesso</label>
  <div><input type="text" id="ca-digitado" data-ca="digitado" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXXX-XXXXX-XXXXX-XXXXX-XXXXX"><button class="ca-botao">Entrar</button></div></form>
</div>
<div data-ca="ligada" hidden>
  <p class="ca-guarde" data-ca="guarde"><b>Salve este código agora. Perdeu, não tem recuperação.</b> Sem ele, ninguém abre seus dados em outro aparelho, nem quem fez o app. Deixe em dois lugares, como um papel e uma mensagem para você mesmo.</p>
  <output class="ca-codigo" data-ca="codigo" aria-label="Código de acesso"></output>
  <div class="ca-botoes"><button type="button" class="ca-botao" data-ca="mostrar"></button><button type="button" class="ca-botao" data-ca="copiar">Copiar</button><button type="button" class="ca-botao" data-ca="baixar">Baixar em arquivo</button><button type="button" class="ca-botao" data-ca="enviar" hidden>Enviar para mim</button></div>
  <label class="ca-check" data-ca="confirma"><input type="checkbox" data-ca="guardei"> Guardei o código e sei que não dá para recuperar</label>
</div>
<p class="ca-aviso" data-ca="info" role="status" hidden></p>
<details><summary>O que é importante saber</summary><ul>
  <li><b>O código é a chave.</b> Quem tiver o código vê e altera tudo. Não mande em grupo.</li>
  <li><b>Não existe "esqueci meu código".</b> Enquanto algum aparelho seu estiver ligado, dá para ver o código nele, em <b>Salvar na nuvem</b>. Se perder o código e os aparelhos, os dados da nuvem não abrem nunca mais.</li>
  <li><b>Os dados vão embaralhados (criptografados)</b> e só abrem com o código.</li>
  <li><b>O código vale só para o ${a.nomeApp}.</b> Cada site tem os dados separados: um não abre os do outro.</li>
  <li><b>Sem internet, continue usando.</b> Fica salvo no navegador e sobe quando a conexão voltar.</li>
  <li>Se a mesma coisa for alterada em dois aparelhos ao mesmo tempo, vale a mudança mais nova. A outra fica guardada neste navegador, e aparece o botão <b>Baixar versão anterior</b>.</li>
  ${(a.avisos || []).map((x) => `<li>${x}</li>`).join("")}
</ul></details>
<p class="ca-pular" data-ca="pular" hidden>Sem código, os dados ficam só neste aparelho. Se o navegador for limpo ou o aparelho estragar, você perde tudo.</p>
<div class="ca-botoes"><button type="button" class="ca-botao" data-ca="copia" hidden>Baixar versão anterior</button><button type="button" class="ca-botao" data-ca="sair" hidden>Sair neste aparelho</button><button type="button" class="ca-botao ca-perigo" data-ca="apagar" hidden>Apagar da nuvem</button><button type="button" class="ca-botao" data-ca="fechar">Fechar</button></div>`;

/* app = {
 *   prefixo, nomeApp, oQue ("seus processos"), cor, url, chavePublica, avisos: [html],
 *   ler():      { nome: dados }  tudo o que este app guarda agora, lido do navegador
 *   aplicar({ trazidos: { nome: dados }, removidos: [nome] })  grava e redesenha
 *   vazio(dados), temDados(), avisoJuntar (texto), aoEntrar(), limparLocal(), aoMudarEstado("", "Ligado" ou "Erro"), convite: elemento, depois(resultado)
 *   entrada: { logo } para o app abrir em tela cheia pedindo o código, até a pessoa entrar ou escolher continuar sem código
 *   chamar: só para testes }  */
export function iniciarCodigo(app) {
  const K = { nuvem: `${app.prefixo}-nuvem`, carimbos: `${app.prefixo}-nuvem-carimbos`, excluidos: `${app.prefixo}-nuvem-excluidos`, conflitos: `${app.prefixo}-nuvem-conflitos`, convite: `${app.prefixo}-codigo-nao-perguntar`, entrada: `${app.prefixo}-sem-codigo` };
  const json = (k, p) => { try { return JSON.parse(localStorage.getItem(k) || "null") ?? p; } catch { return p; } };
  const guardar = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  const flag = (area, k) => { try { return area.getItem(k) === "1"; } catch { return false; } };
  const chamar = app.chamar || conectarBanco(app);
  const abrir = (codigo) => abrirNuvem(codigo, app.prefixo, chamar, { vazio: app.vazio });

  let nuvem = null, codigo = "", erro = "", em = 0, ocupada = false, relogio = 0, mostrar = false, novo = false, fila = Promise.resolve(), encerrado = false, entrando = false, modoEntrar = false;

  const estilo = document.createElement("style"); estilo.textContent = CSS; document.head.append(estilo);
  const janela = document.createElement("dialog");
  janela.className = "ca-janela"; janela.setAttribute("aria-labelledby", "ca-titulo"); janela.style.setProperty("--ca-cor", app.cor);
  janela.innerHTML = HTML(app); document.body.append(janela);
  const $ = (n) => janela.querySelector(`[data-ca="${n}"]`);

  function toque(texto) {
    document.querySelector(".ca-toque")?.remove();
    const d = document.createElement("div"); d.className = "ca-toque"; d.setAttribute("role", "status"); d.textContent = texto;
    (janela.open ? janela : document.body).append(d); setTimeout(() => d.remove(), 5000);
  }
  // Dá a cada dado a hora em que mudou. Dado que já existia antes do código fica com 0.
  function carimbar(primeira = false) {
    const antes = json(K.carimbos, {}), depois = {}, regs = {}, agora = Date.now();
    for (const [n, d] of Object.entries(app.ler())) {
      const m = resumo(d), velho = antes[n];
      depois[n] = velho?.m === m ? velho : { m, em: primeira ? 0 : agora };
      regs[n] = { d, em: depois[n].em };
    }
    guardar(K.carimbos, depois);
    return regs;
  }
  const agendar = () => { if (!nuvem) return; clearTimeout(relogio); relogio = setTimeout(sincronizar, 3000); };
  function sincronizar() {
    clearTimeout(relogio);
    const p = fila.then(() => navigator.locks ? navigator.locks.request(K.nuvem, tarefa) : tarefa());
    fila = p.catch(() => {});
    return p.catch((e) => {
      console.error(e);
      erro = e.codigo === "codigo_nao_encontrado" ? "Os dados deste código foram apagados da nuvem. O que está neste navegador continua aqui. Clique em Sair para criar outro código."
        : e.codigo || e.passageiro ? e.message : "Não consegui atualizar a nuvem. Vou tentar de novo sozinho.";
      desenhar(); return null;
    });
  }
  async function tarefa() {
    const g = json(K.nuvem, null);
    if (nuvem && g?.codigo !== codigo) { zerar(); return null; } // saiu em outra aba
    if (!nuvem) return null;
    const minha = nuvem; ocupada = true; desenhar();
    try {
      const antes = carimbar(), fim = await minha.sincronizar(g.estado, antes, json(K.excluidos, {}));
      if (nuvem !== minha) return null;
      // O que a pessoa mudou durante a troca continua valendo; esse item é resolvido na próxima
      const agora = app.ler(), igual = (n) => estavel(agora[n]) === estavel(antes[n]?.d);
      const adiar = (n) => { const v = g.estado?.itens?.[n]; if (v) fim.estado.itens[n] = v; else delete fim.estado.itens[n]; fim.estado.desde = g.estado?.desde || 0; agendar(); return false; };
      const trazidos = fim.trazidos.filter((n) => igual(n) || adiar(n)), removidos = fim.removidos.filter((n) => igual(n) || adiar(n));
      if (fim.conflitos.length) guardar(K.conflitos, [...json(K.conflitos, []), ...fim.conflitos.map((c) => ({ ...c, guardadoEm: Date.now() }))].slice(-50));
      if (trazidos.length || removidos.length) {
        app.aplicar({ trazidos: Object.fromEntries(trazidos.map((n) => [n, fim.registros[n].d])), removidos });
        // a hora original vem junto, para o próximo aparelho comparar certo
        const c = json(K.carimbos, {});
        for (const n of trazidos) c[n] = { m: resumo(fim.registros[n].d), em: fim.registros[n].em || 0 };
        for (const n of removidos) delete c[n];
        guardar(K.carimbos, c);
      }
      guardar(K.nuvem, { codigo, estado: fim.estado });
      if (fim.conflitos.length) toque("Algo foi alterado em dois aparelhos. Ficou a versão mais nova; a outra está em Salvar na nuvem, Baixar versão anterior.");
      em = Date.now(); erro = fim.ilegiveis ? `${fim.ilegiveis} item(ns) da nuvem não puderam ser lidos.` : "";
      app.depois?.({ trazidos, removidos });
      return { trazidos, removidos };
    } finally { ocupada = false; desenhar(); }
  }

  function desenhar() {
    if (encerrado) return;
    app.aoMudarEstado?.(!nuvem ? "" : erro ? "Erro" : "Ligado");
    $("desligada").hidden = !!nuvem; $("ligada").hidden = !nuvem; $("sair").hidden = $("apagar").hidden = !nuvem;
    $("copia").hidden = !json(K.conflitos, []).length;
    const ver = mostrar || novo;
    $("codigo").textContent = ver ? codigo : codigo.replace(/[^-]/g, "•");
    $("mostrar").textContent = ver ? "Esconder código" : "Mostrar código"; $("mostrar").hidden = novo;
    $("guarde").hidden = $("confirma").hidden = !novo;
    janela.classList.toggle("ca-entrada", entrando); janela.classList.toggle("ca-novo", novo);
    $("titulo").textContent = novo ? "Salve o seu código" : entrando || (modoEntrar && !nuvem) ? "Entrar" : "Salvar na nuvem";
    $("opcoes-salvar").hidden = modoEntrar;
    $("pular").hidden = !entrando || !!nuvem;
    $("fechar").textContent = !entrando ? "Fechar" : nuvem ? "Entrar no app" : "Continuar sem entrar";
    $("fechar").classList.toggle("ca-forte", (entrando || novo) && !!nuvem);
    $("fechar").disabled = novo && !$("guardei").checked || entrando && ocupada && !nuvem;
    if (entrando && nuvem) $("sair").hidden = $("apagar").hidden = true;
    const info = $("info");
    info.textContent = erro || (ocupada && !em ? "Enviando…" : nuvem && em ? `Tudo salvo na nuvem. Última atualização às ${new Date(em).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}.` : "");
    info.hidden = !info.textContent; info.classList.toggle("ca-erro", !!erro);
    $("criar").disabled = ocupada;
    if (app.convite) app.convite.hidden = !!nuvem || flag(localStorage, K.convite) || flag(sessionStorage, K.convite);
  }
  if (app.convite) {
    app.convite.classList.add("ca-convite"); app.convite.style.setProperty("--ca-cor", app.cor); app.convite.hidden = true;
    app.convite.innerHTML = `<p><b>Quer abrir ${app.oQue} em qualquer aparelho?</b> Salve na nuvem para acessar seus dados em outro aparelho, sem cadastro nem senha. Se já salvou, toque em Entrar.</p><div class="ca-botoes"><button type="button" class="ca-botao ca-forte">Salvar na nuvem</button><button type="button" class="ca-botao">Entrar</button><button type="button" class="ca-botao">Agora não</button><button type="button" class="ca-botao">Não mostrar mais</button></div>`;
    const [sim, entrar, depois, nunca] = app.convite.querySelectorAll("button");
    sim.onclick = () => mostrarJanela();
    entrar.onclick = () => mostrarJanela(true);
    depois.onclick = () => { try { sessionStorage.setItem(K.convite, "1"); } catch { /* ignora */ } app.convite.hidden = true; };
    nunca.onclick = () => { try { localStorage.setItem(K.convite, "1"); } catch { /* ignora */ } app.convite.hidden = true; };
  }
  function mostrarEntrada() { if (!app.entrada || nuvem || flag(localStorage, K.entrada)) return; entrando = true; mostrarJanela(); }
  function mostrarJanela(paraEntrar = false) { modoEntrar = paraEntrar === true; mostrar = false; desenhar(); if (!janela.open) janela.showModal(); $("info").scrollIntoView?.({ block: "nearest" }); }
  const podeFechar = () => {
    if (novo && !$("guardei").checked && !confirm("Você ainda não confirmou que guardou o código. Código perdido não tem recuperação. Fechar mesmo assim?")) return false;
    novo = false; mostrar = false; desenhar(); return true;
  };
  $("fechar").onclick = () => {
    if (entrando && !nuvem) { try { localStorage.setItem(K.entrada, "1"); sessionStorage.setItem(K.convite, "1"); } catch { /* ignora */ } }
    if (podeFechar()) janela.close();
  };
  janela.addEventListener("cancel", (e) => { if (entrando || !podeFechar()) e.preventDefault(); });
  janela.addEventListener("close", () => { modoEntrar = false; if (entrando) { entrando = false; novo = false; desenhar(); } });
  $("guardei").onchange = desenhar;
  $("enviar").hidden = !navigator.share;
  $("enviar").onclick = () => navigator.share({ title: `Código do ${app.nomeApp}`, text: textoCodigo() }).catch(() => {});
  $("mostrar").onclick = () => { mostrar = !mostrar; desenhar(); };
  $("copiar").onclick = async () => {
    try { await navigator.clipboard.writeText(codigo); $("copiar").textContent = "Copiado!"; setTimeout(() => ($("copiar").textContent = "Copiar"), 1800); }
    catch { prompt("Copie o código abaixo:", codigo); }
  };
  function baixar(nome, texto, tipo) {
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([texto], { type: tipo })); a.download = nome; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  const textoCodigo = () => `${app.nomeApp}: meu código\n\n${codigo}\n\nPara abrir em outro aparelho:\n1. Abra ${location.origin}\n2. Clique em Entrar ou abra Salvar na nuvem pelo menu\n3. Digite o código acima\n\nNÃO PERCA: este código não tem recuperação.\nQuem tem o código vê e altera os seus dados. Não mande para grupos.\n`;
  $("baixar").onclick = () => baixar(`codigo-${app.prefixo}.txt`, textoCodigo(), "text/plain;charset=utf-8");
  $("copia").onclick = () => baixar(`${app.prefixo}-versao-anterior-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify({ app: app.prefixo, version: 1, exportedAt: new Date().toISOString(), versoesAnteriores: json(K.conflitos, []) }, null, 2), "application/json");

  async function ligar(cod, criar) {
    erro = "";
    const temAqui = app.temDados ? app.temDados() : Object.values(app.ler()).some((d) => !app.vazio?.(d));
    if (!criar && temAqui && app.avisoJuntar && !confirm(app.avisoJuntar)) return;
    ocupada = true; desenhar();
    try {
      const n = await abrir(cod);
      if (criar) await n.criar(); else await n.sincronizar(null, {}); // confere se o código existe antes de ligar
      if (!criar) app.aoEntrar?.(); // o app tira o que é só padrão de fábrica, para não voltar o que foi apagado
      localStorage.removeItem(K.carimbos); localStorage.removeItem(K.excluidos); carimbar(true);
      guardar(K.nuvem, { codigo: cod, estado: null });
      nuvem = n; codigo = cod; em = 0; novo = criar; mostrar = false; $("guardei").checked = false; $("digitado").value = "";
    } catch (e) { console.error(e); erro = e.codigo || e.passageiro ? e.message.replace(" Vou tentar de novo sozinho.", " Tente de novo.") : "Não consegui ligar a nuvem. Atualize a página e tente de novo."; return; }
    finally { ocupada = false; desenhar(); }
    const fim = await sincronizar();
    if (!criar && (entrando || (modoEntrar && fim))) janela.close();
    if (fim && !criar) toque("Código aceito. Tudo pronto neste aparelho.");
  }
  $("criar").onclick = () => ligar(novoCodigo(), true);
  $("form").onsubmit = (e) => {
    e.preventDefault();
    const c = normalizarCodigo($("digitado").value);
    if (!c) { erro = "Código incompleto ou com letra trocada. São 5 grupos de 5 letras e números."; desenhar(); return; }
    ligar(c, false);
  };
  function zerar() { clearTimeout(relogio); nuvem = null; codigo = ""; erro = ""; em = 0; novo = false; mostrar = false; desenhar(); }
  function desligar() { for (const k of [K.nuvem, K.carimbos, K.excluidos]) localStorage.removeItem(k); zerar(); }
  $("sair").onclick = async () => {
    if (!confirm("Sair neste aparelho? Seus dados continuam na nuvem. Para voltar, você vai precisar do código.")) return;
    const apagada = erro.startsWith("Os dados deste código foram apagados"), salvo = apagada ? null : await sincronizar();
    if (!salvo && !apagada && !confirm("Não consegui enviar as últimas mudanças para a nuvem. Sair mesmo assim? Seus dados continuam neste navegador.")) return;
    const limpar = salvo && confirm("Apagar também a cópia deste navegador?\n\nOK: apaga daqui (use em aparelho de outra pessoa). A nuvem não muda.\nCancelar: mantém a cópia aqui.");
    desligar();
    if (limpar) { localStorage.removeItem(K.conflitos); localStorage.removeItem(K.entrada); app.limparLocal(); mostrarEntrada(); }
  };
  $("apagar").onclick = async () => {
    if (!confirm("Apagar TUDO da nuvem? O código para de funcionar em todos os aparelhos. Não dá para desfazer.\n\nO que está neste navegador continua aqui.")) return;
    try { await nuvem.apagar(); desligar(); toque("Dados apagados da nuvem."); }
    catch (e) { console.error(e); erro = "Não consegui apagar agora. Confira a internet e tente de novo."; desenhar(); }
  };
  const aoVoltar = () => { if (nuvem) sincronizar(); };
  addEventListener("online", aoVoltar); document.addEventListener("visibilitychange", aoVoltar);
  const intervalo = setInterval(() => { if (nuvem && document.visibilityState === "visible") sincronizar(); }, 60000);
  (async () => {
    const c = normalizarCodigo(json(K.nuvem, null)?.codigo);
    if (c) { try { const n = await abrir(c); if (encerrado) return; nuvem = n; codigo = c; } catch (e) { console.error(e); } }
    desenhar(); if (nuvem) sincronizar(); else if (!c) mostrarEntrada();
  })();

  return {
    abrir: mostrarJanela,
    entrar: () => mostrarJanela(true),
    mudou: agendar, // o app chama depois de salvar
    ligada: () => !!json(K.nuvem, null),
    // Para o botão "Apagar dados da nuvem" do próprio app. O app confirma antes e apaga o que está neste navegador depois.
    async apagarNuvem() { if (!nuvem) throw new Error("nuvem desligada"); await nuvem.apagar(); desligar(); localStorage.removeItem(K.conflitos); },
    // O app chama quando a PESSOA exclui algo. Sem isso, o que sumiu daqui é baixado de novo.
    excluiu(nomes) { if (!json(K.nuvem, null)) return; const x = json(K.excluidos, {}); for (const n of [].concat(nomes)) x[n] = Date.now(); guardar(K.excluidos, x); agendar(); },
    encerrar() { encerrado = true; clearTimeout(relogio); clearInterval(intervalo); removeEventListener("online", aoVoltar); document.removeEventListener("visibilitychange", aoVoltar); janela.remove(); estilo.remove(); },
  };
}
