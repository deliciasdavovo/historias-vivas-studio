// Servidor intermediário do Histórias Vivas para a API Agnes Video 2.5 Flash.
// Roda como Cloudflare Worker. A chave da Agnes fica guardada como segredo no
// Cloudflare (AGNES_API_KEY) e nunca aparece no site nem no GitHub.
//
// Segredos/variáveis no Cloudflare (Settings → Variables and Secrets):
//   AGNES_API_KEY  (segredo)  chave da API da Agnes
//   SENHA_SITE     (segredo)  senha que você digita no site para poder gerar
//   ORIGEM         (opcional) site autorizado; padrão https://deliciasdavovo.github.io

const AGNES = 'https://apihub.agnes-ai.com';
const MODELO = 'agnes-video-2.5-flash';
const PROPORCOES = ['21:9', '16:9', '4:3', '1:1', '3:4', '9:16'];

export default {
  async fetch(request, env) {
    const origem = env.ORIGEM || 'https://deliciasdavovo.github.io';
    const cors = {
      'Access-Control-Allow-Origin': origem,
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, X-Senha',
      'Access-Control-Max-Age': '86400',
      'Vary': 'Origin',
    };
    const json = (obj, status = 200) =>
      new Response(JSON.stringify(obj), { status, headers: { ...cors, 'Content-Type': 'application/json; charset=utf-8' } });

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (!env.AGNES_API_KEY || !env.SENHA_SITE) return json({ erro: 'Servidor sem AGNES_API_KEY ou SENHA_SITE configurados.' }, 500);
    if (request.headers.get('X-Senha') !== env.SENHA_SITE) return json({ erro: 'Senha do servidor incorreta.' }, 401);

    const url = new URL(request.url);
    const auth = { Authorization: 'Bearer ' + env.AGNES_API_KEY };

    try {
      // Teste de conexão usado pelo botão "Testar" do site.
      if (url.pathname === '/ping') return json({ ok: true, modelo: MODELO });

      // Cria a tarefa de vídeo.
      if (url.pathname === '/gerar' && request.method === 'POST') {
        const p = await request.json();
        const prompt = String(p.prompt || '').trim();
        if (!prompt) return json({ erro: 'Prompt vazio.' }, 400);
        const segundos = Math.min(12, Math.max(4, Math.round(Number(p.seconds) || 10)));
        const imagens = (Array.isArray(p.images) ? p.images : [])
          .filter(x => typeof x === 'string' && /^https:\/\//.test(x)).slice(0, 5);
        const corpo = {
          model: MODELO,
          prompt,
          mode: imagens.length ? 'reference' : 'text',
          seconds: String(segundos),
          size: '720P',
          aspect_ratio: PROPORCOES.includes(p.aspect_ratio) ? p.aspect_ratio : '9:16',
          n: 1,
        };
        if (imagens.length) corpo.images = imagens;
        if (Number.isInteger(p.seed)) corpo.seed = p.seed;
        const r = await fetch(AGNES + '/v1/videos', {
          method: 'POST',
          headers: { ...auth, 'Content-Type': 'application/json' },
          body: JSON.stringify(corpo),
        });
        return json(await lerJSON(r), r.status);
      }

      // Consulta o andamento da tarefa.
      if (url.pathname === '/status' && request.method === 'GET') {
        const id = url.searchParams.get('video_id') || '';
        if (!/^[\w.:-]{1,200}$/.test(id)) return json({ erro: 'video_id inválido.' }, 400);
        const r = await fetch(AGNES + '/agnesapi?video_id=' + encodeURIComponent(id) + '&model_name=' + MODELO, { headers: auth });
        return json(await lerJSON(r), r.status);
      }

      // Baixa o vídeo pronto (evita bloqueio do navegador ao salvar o arquivo no site).
      if (url.pathname === '/baixar' && request.method === 'GET') {
        const alvo = url.searchParams.get('url') || '';
        if (!/^https:\/\//.test(alvo)) return json({ erro: 'Endereço de vídeo inválido.' }, 400);
        const r = await fetch(alvo);
        if (!r.ok) return json({ erro: 'Não foi possível baixar o vídeo (' + r.status + ').' }, 502);
        return new Response(r.body, {
          headers: { ...cors, 'Content-Type': r.headers.get('Content-Type') || 'video/mp4', 'Cache-Control': 'no-store' },
        });
      }

      return json({ erro: 'Rota não encontrada.' }, 404);
    } catch (e) {
      return json({ erro: 'Falha no servidor: ' + (e && e.message ? e.message : e) }, 502);
    }
  },
};

async function lerJSON(r) {
  const texto = await r.text();
  try { return JSON.parse(texto); } catch { return { erro: texto.slice(0, 500) || ('HTTP ' + r.status) }; }
}
