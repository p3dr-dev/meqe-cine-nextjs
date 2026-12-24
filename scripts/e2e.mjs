#!/usr/bin/env node
/**
 * Teste end-to-end do Meqe Cine contra um servidor em execução.
 * Uso: CINEMA_ADMIN_TOKEN=<token> node scripts/e2e.mjs
 * Requer um banco já migrado. Cria uma sessão de teste e a fecha ao final.
 */
import { randomUUID } from 'node:crypto';
import pg from 'pg';

const BASE = process.env.E2E_BASE_URL ?? process.env.APP_BASE_URL ?? 'http://localhost:3000';
const DATABASE_URL = process.env.DATABASE_URL;
const TOKEN = process.env.CINEMA_ADMIN_TOKEN;
if (!TOKEN || TOKEN.length < 32) {
  console.error('Defina CINEMA_ADMIN_TOKEN (32+ caracteres) para rodar o E2E.');
  process.exit(1);
}

const results = [];
function check(name, ok, proof) {
  results.push({ name, ok });
  console.log((ok ? 'PASS' : 'FAIL') + ' | ' + name + ' | ' + proof);
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function call(path, init = {}) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      const response = await fetch(BASE + path, init);
      const text = await response.text();
      let json;
      try { json = JSON.parse(text); } catch { json = undefined; }
      return { status: response.status, headers: response.headers, json, text };
    } catch (error) {
      // Conexões keep-alive podem ser resetadas pelo servidor; POSTs são seguros aqui
      // porque carregam Idempotency-Key.
      const detail = String(error) + ' ' + String(error?.cause?.code ?? error?.cause ?? '');
      if (attempt >= 3 || !detail.includes('ECONNRESET')) throw error;
      await sleep(300 * attempt);
    }
  }
}

const admin = { Authorization: 'Bearer ' + TOKEN, 'Content-Type': 'application/json' };
const seats = ['A1', 'A2', 'A3', 'A4', 'B1', 'B2', 'B3', 'B4', 'C1', 'C2', 'C3', 'C4'];

// Horario unico por execucao: tenta minutos diferentes para nao colidir com sessoes antigas.
async function createScreening() {
  const base = new Date(Date.now() + 40 * 24 * 60 * 60 * 1000);
  base.setUTCSeconds(0, 0);
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const candidate = new Date(base.getTime() + attempt * 7 * 60 * 1000);
    const result = await call('/api/admin/sessoes', {
      method: 'POST', headers: admin,
      body: JSON.stringify({ title: 'Sessão E2E ' + Date.now(), startsAt: candidate.toISOString(), seats }),
    });
    if (result.status === 201) return result;
    if (result.status !== 409) return result;
  }
  return { status: 409, json: { error: 'SCREENING_CONFLICT' } };
}

// O PGlite tem um único processo de banco: conexões externas podem ser resetadas
// enquanto o servidor também usa o socket. Reabre e tenta de novo.
const withDb = DATABASE_URL
  ? async (work) => {
      for (let attempt = 1; ; attempt += 1) {
        const db = new pg.Pool({ connectionString: DATABASE_URL, max: 1 });
        try {
          return await work(db);
        } catch (error) {
          if (attempt >= 5 || !String(error).includes('ECONNRESET')) throw error;
          // Espera o pool do servidor devolver a conexão ao socket único.
          await sleep(1000 * 2 ** (attempt - 1));
        } finally {
          await db.end();
        }
      }
    }
  : undefined;

let screeningId = '';
try {
  const home = await call('/');
  check('Site responde', home.status === 200 && home.text.includes('MEQE CINE'), 'HTTP ' + home.status + ', ' + home.text.length + ' bytes');

  if (withDb) {
    await withDb(async (db) => {
      await db.query('DELETE FROM cinema_reservation_rate_limits');
      await db.query('DELETE FROM cinema_admin_login_rate_limits');
    });
  }

  // Headers de segurança: CSP com nonce diferente a cada requisição, nosniff e frame DENY.
  const firstCsp = home.headers.get('content-security-policy') ?? '';
  const firstNonce = (firstCsp.match(/'nonce-([^']+)'/) ?? [])[1] ?? '';
  const secondCsp = (await call('/')).headers.get('content-security-policy') ?? '';
  const secondNonce = (secondCsp.match(/'nonce-([^']+)'/) ?? [])[1] ?? '';
  const nosniff = home.headers.get('x-content-type-options') === 'nosniff';
  const frameDeny = home.headers.get('x-frame-options') === 'DENY';
  check(
    'Headers de segurança com CSP por requisição',
    firstCsp.includes("default-src 'self'") && firstNonce !== '' && firstNonce !== secondNonce && nosniff && frameDeny,
    'nonce por requisição=' + (firstNonce !== '' && firstNonce !== secondNonce) + ', nosniff=' + nosniff + ', frame-options=' + home.headers.get('x-frame-options'),
  );

  const ldMatch = home.text.match(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/);
  let ld = null;
  try { ld = JSON.parse(ldMatch?.[1] ?? 'null'); } catch { ld = null; }
  check(
    'JSON-LD do cinema',
    ld?.['@context'] === 'https://schema.org' && ld?.['@type'] === 'MovieTheater' &&
      ld?.name === 'Meqe Cine' && ld?.address?.addressLocality === 'Tupã' &&
      ld?.address?.postalCode === '17600-070' && Array.isArray(ld?.sameAs) && ld.sameAs.length === 2 &&
      typeof ld?.url === 'string',
    JSON.stringify({ tipo: ld?.['@type'], nome: ld?.name, cidade: ld?.address?.addressLocality, sameAs: ld?.sameAs?.length, url: ld?.url }),
  );

  check(
    'Metadados da home',
    home.text.includes('rel="canonical"') && home.text.includes('property="og:title"'),
    'canonical=' + home.text.includes('rel="canonical"') + ', openGraph=' + home.text.includes('property="og:title"'),
  );
  const ogImageRaw = (home.text.match(/<meta property="og:image" content="([^"]+)"/) ?? [])[1] ?? '';
  const ogImage = ogImageRaw.replace(/&amp;/g, '&');
  const ogResponse = ogImage ? await fetch(ogImage.startsWith('http') ? ogImage : BASE + ogImage) : null;
  check(
    'Open Graph image gerada',
    !!ogResponse && ogResponse.status === 200 && (ogResponse.headers.get('content-type') ?? '').includes('image/png'),
    'og:image=' + ogImage.slice(0, 70) + (ogResponse ? ', HTTP ' + ogResponse.status : ''),
  );

  const homeLd = [...home.text.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)]
    .map((match) => { try { return JSON.parse(match[1]); } catch { return null; } })
    .filter(Boolean);
  const itemList = homeLd.find((item) => item['@type'] === 'ItemList');
  const publicasAgora = ((await call('/api/sessoes')).json?.screenings ?? []).length;
  check(
    'Cartazes da programação',
    publicasAgora === 0 ? !home.text.includes('poster-grid') : home.text.includes('poster-grid') && home.text.includes('movie-poster'),
    'sessões públicas=' + publicasAgora + ', cartazes=' + home.text.includes('movie-poster'),
  );

  check(
    'JSON-LD da programação (ItemList)',
    publicasAgora === 0 ? !itemList : itemList?.itemListElement?.length === publicasAgora,
    'sessões públicas=' + publicasAgora + ', itens no JSON-LD=' + (itemList?.itemListElement?.length ?? 0),
  );

  const ldScriptTag = (home.text.match(/<script[^>]*application\/ld\+json[^>]*>/) ?? [])[0] ?? '';
  const ldNonce = (ldScriptTag.match(/nonce="([^"]+)"/) ?? [])[1] ?? '';
  const cspNonce = (firstCsp.match(/'nonce-([^']+)'/) ?? [])[1] ?? '';
  check('JSON-LD usa o nonce da CSP', ldNonce !== '' && ldNonce === cspNonce, 'nonce igual=' + (ldNonce === cspNonce));

  const manifest = await call('/manifest.webmanifest');
  check('Manifest PWA', manifest.status === 200 && (manifest.json?.name ?? '').includes('Meqe Cine'), 'HTTP ' + manifest.status + ', name=' + (manifest.json?.name ?? '-'));

  // Ícones: o manifest lista 192/512/maskable e cada PNG servido tem a dimensão declarada.
  const pngSize = (buffer) => {
    const view = new DataView(buffer);
    return { png: view.getUint32(0) === 0x89504e47, width: view.getUint32(16), height: view.getUint32(20) };
  };
  const iconChecks = [];
  for (const icon of manifest.json?.icons ?? []) {
    const response = await fetch(BASE + icon.src);
    const dims = pngSize(await response.arrayBuffer());
    iconChecks.push({
      src: icon.src,
      purpose: icon.purpose ?? 'any',
      status: response.status,
      sizes: icon.sizes,
      real: dims.width + 'x' + dims.height,
      ok: response.status === 200 && dims.png && icon.sizes === dims.width + 'x' + dims.height,
    });
  }
  const iconsOk =
    iconChecks.length >= 3 &&
    iconChecks.every((item) => item.ok) &&
    iconChecks.some((item) => item.real === '192x192') &&
    iconChecks.some((item) => item.real === '512x512' && item.purpose === 'any') &&
    iconChecks.some((item) => item.real === '512x512' && item.purpose === 'maskable');
  check(
    'Ícones do manifest com dimensões corretas',
    iconsOk,
    iconChecks.map((item) => item.src + '=' + item.real + (item.purpose !== 'any' ? '/' + item.purpose : '')).join(', '),
  );

  const homeHtml = (await call('/')).text;
  const appleHref = (homeHtml.match(/<link rel="apple-touch-icon" href="([^"]+)"/) ?? [])[1];
  const appleResponse = appleHref ? await fetch(BASE + appleHref) : null;
  const appleDims = appleResponse ? pngSize(await appleResponse.arrayBuffer()) : { width: 0, height: 0 };
  check(
    'Apple touch icon 180x180',
    !!appleResponse && appleResponse.status === 200 && appleDims.width === 180 && appleDims.height === 180,
    (appleHref ?? 'ausente') + ' -> ' + appleDims.width + 'x' + appleDims.height,
  );

  const sw = await call('/sw.js');
  check('Service worker servido', sw.status === 200 && sw.text.includes('meqe-cine'), 'HTTP ' + sw.status + ', ' + sw.text.length + ' bytes');

  const robots = await call('/robots.txt');
  const robotsType = robots.headers.get('content-type') ?? '';
  check(
    'robots.txt servido',
    robots.status === 200 && robotsType.includes('text/plain') && robots.text.includes('User-Agent') && robots.text.includes('/admin') && robots.text.includes('/api'),
    'HTTP ' + robots.status + ', ' + robotsType + ', ' + robots.text.replace(/\s+/g, ' ').slice(0, 90),
  );

  const sitemap = await call('/sitemap.xml');
  const sitemapType = sitemap.headers.get('content-type') ?? '';
  const sitemapUrls = (sitemap.text.match(/<loc>/g) ?? []).length;
  check(
    'sitemap.xml servido',
    sitemap.status === 200 && sitemapType.includes('xml') && sitemap.text.includes('<urlset') &&
      sitemapUrls === 4 && sitemap.text.includes('/meia-entrada') && sitemap.text.includes('/privacidade'),
    'HTTP ' + sitemap.status + ', ' + sitemapType + ', urls=' + sitemapUrls,
  );

  const privacy = await call('/privacidade');
  check(
    'Política de privacidade publicada',
    privacy.status === 200 && privacy.text.includes('Política de privacidade') && privacy.text.includes('Retenção') && privacy.text.includes('Controlador'),
    'HTTP ' + privacy.status + ', ' + privacy.text.length + ' bytes',
  );
  check('Rodapé com link da política de privacidade', homeHtml.includes('href="/privacidade"'), 'link presente=' + homeHtml.includes('href="/privacidade"'));

  const meia = await call('/meia-entrada');
  check(
    'Página de meia-entrada publicada',
    meia.status === 200 && meia.text.includes('Meia-entrada') && meia.text.includes('Documentos aceitos') && meia.text.includes('40%'),
    'HTTP ' + meia.status + ', ' + meia.text.length + ' bytes',
  );
  check('Rodapé com link da meia-entrada', homeHtml.includes('href="/meia-entrada"'), 'link presente=' + homeHtml.includes('href="/meia-entrada"'));

  for (const [pagina, titulo] of [['/privacidade', 'Política de privacidade'], ['/meia-entrada', 'Meia-entrada']]) {
    const resposta = await call(pagina);
    const temNav = resposta.text.includes('class="main-nav"') &&
      resposta.text.includes('href="/reserva"') && resposta.text.includes('href="/admin"');
    const temRodape = resposta.text.includes('class="footer"') && resposta.text.includes('Caingangs');
    const temTitulo = resposta.text.includes('<title>' + titulo);
    check(
      'Estrutura da página ' + pagina,
      resposta.status === 200 && temNav && temRodape && temTitulo,
      'HTTP ' + resposta.status + ', nav=' + temNav + ', rodapé=' + temRodape + ', título=' + temTitulo,
    );

    const temCanonical = resposta.text.includes('rel="canonical"') && resposta.text.includes(pagina);
    const temOpenGraph = resposta.text.includes('property="og:title"') && resposta.text.includes('property="og:url"');
    check(
      'Metadados da página ' + pagina,
      temCanonical && temOpenGraph,
      'canonical=' + temCanonical + ', openGraph=' + temOpenGraph,
    );

    const pageLd = [...resposta.text.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)]
      .map((match) => { try { return JSON.parse(match[1]); } catch { return null; } })
      .filter(Boolean);
    const breadcrumb = pageLd.find((item) => item['@type'] === 'BreadcrumbList');
    check(
      'Breadcrumb da página ' + pagina,
      (breadcrumb?.itemListElement?.length ?? 0) >= 2 && breadcrumb?.itemListElement?.[0]?.name === 'Início',
      'itens=' + (breadcrumb?.itemListElement?.length ?? 0),
    );
  }

  const minha = await call('/reserva');
  check(
    'Painel do cliente /reserva',
    minha.status === 200 && minha.text.includes('Minhas reservas') && minha.text.includes('rel="canonical"'),
    'HTTP ' + minha.status + ', canonical=' + minha.text.includes('rel="canonical"'),
  );

  const auth = await call('/api/admin/auth', { headers: { Authorization: 'Bearer ' + TOKEN } });
  check('Login admin (Bearer)', auth.status === 200 && auth.json?.authenticated === true, 'HTTP ' + auth.status + ' ' + auth.text);

  const loginNoOrigin = await call('/api/admin/auth', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token: TOKEN }),
  });
  check('Login admin sem Origin é recusado', loginNoOrigin.status === 403, 'HTTP ' + loginNoOrigin.status + ' ' + (loginNoOrigin.json?.error ?? ''));

  const loginBadJson = await call('/api/admin/auth', {
    method: 'POST',
    headers: { Origin: BASE, 'Content-Type': 'application/json' },
    body: '{token:',
  });
  check('Login admin com JSON inválido é recusado', loginBadJson.status === 400, 'HTTP ' + loginBadJson.status);

  // Fluxo de sessão da interface: login define cookie HttpOnly, chamadas usam o cookie, logout limpa.
  // Contas: cadastro de cliente, sessão, logout revogado, conta admin acessando o painel.
  const customerEmail = 'cliente.' + Date.now() + '@example.com';
  let customerPassword = 'senha-segura-123';
  const customerBody = JSON.stringify({ name: 'Cliente Teste', email: customerEmail, password: customerPassword, phone: '14999999999' });
  const cadastro = await call('/api/auth/cadastro', {
    method: 'POST', headers: { Origin: BASE, 'Content-Type': 'application/json' }, body: customerBody,
  });
  let customerCookie = (cadastro.headers.get('set-cookie') ?? '').match(/meqe_user=[^;]+/)?.[0] ?? '';
  check(
    'Cadastro de cliente',
    cadastro.status === 201 && cadastro.json?.user?.role === 'customer' && customerCookie !== '',
    'HTTP ' + cadastro.status + ', papel=' + (cadastro.json?.user?.role ?? '-'),
  );

  const duplicate = await call('/api/auth/cadastro', {
    method: 'POST', headers: { Origin: BASE, 'Content-Type': 'application/json' }, body: customerBody,
  });
  check('E-mail duplicado é recusado', duplicate.status === 409, 'HTTP ' + duplicate.status + ' ' + (duplicate.json?.error ?? ''));

  const invalidSignup = await call('/api/auth/cadastro', {
    method: 'POST', headers: { Origin: BASE, 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'x', email: 'nao-e-email', password: '123' }),
  });
  check('Cadastro inválido é recusado', invalidSignup.status === 400, 'HTTP ' + invalidSignup.status);

  const customerSession = await call('/api/auth/me', { headers: { Cookie: customerCookie } });
  check('Sessão do cliente ativa', customerSession.status === 200 && customerSession.json?.user?.email === customerEmail, 'HTTP ' + customerSession.status);
  // O checkout usa esses campos para pré-preencher nome, telefone e e-mail.
  check(
    'Dados da conta disponíveis para o checkout',
    customerSession.json?.user?.name === 'Cliente Teste' &&
      customerSession.json?.user?.phone === '14999999999' &&
      customerSession.json?.user?.email === customerEmail,
    JSON.stringify({ nome: customerSession.json?.user?.name, telefone: customerSession.json?.user?.phone, email: customerSession.json?.user?.email }),
  );

  // Troca de senha: exige login e a senha atual correta; sessões antigas são encerradas.
  const senhaSemLogin = await call('/api/auth/senha', {
    method: 'POST', headers: { Origin: BASE, 'Content-Type': 'application/json' },
    body: JSON.stringify({ currentPassword: customerPassword, newPassword: 'outra-senha-123' }),
  });
  check('Troca de senha exige login', senhaSemLogin.status === 401, 'HTTP ' + senhaSemLogin.status);

  const senhaAtualErrada = await call('/api/auth/senha', {
    method: 'POST', headers: { Origin: BASE, 'Content-Type': 'application/json', Cookie: customerCookie },
    body: JSON.stringify({ currentPassword: 'senha-errada-123', newPassword: 'outra-senha-123' }),
  });
  check('Troca de senha recusa senha atual errada', senhaAtualErrada.status === 401, 'HTTP ' + senhaAtualErrada.status);

  const novaSenha = 'senha-nova-456';
  const senhaTrocada = await call('/api/auth/senha', {
    method: 'POST', headers: { Origin: BASE, 'Content-Type': 'application/json', Cookie: customerCookie },
    body: JSON.stringify({ currentPassword: customerPassword, newPassword: novaSenha }),
  });
  check('Troca de senha válida', senhaTrocada.status === 200 && senhaTrocada.json?.changed === true, 'HTTP ' + senhaTrocada.status);

  const loginSenhaAntiga = await call('/api/auth/login', {
    method: 'POST', headers: { Origin: BASE, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: customerEmail, password: customerPassword }),
  });
  check('Senha antiga não funciona mais', loginSenhaAntiga.status === 401, 'HTTP ' + loginSenhaAntiga.status);
  customerPassword = novaSenha;

  const profileNoLogin = await call('/api/auth/perfil', {
    method: 'PATCH', headers: { Origin: BASE, 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Teste Perfil', phone: '14988887777' }),
  });
  check('Edição de perfil exige login', profileNoLogin.status === 401, 'HTTP ' + profileNoLogin.status);

  const profileInvalid = await call('/api/auth/perfil', {
    method: 'PATCH', headers: { Origin: BASE, 'Content-Type': 'application/json', Cookie: customerCookie },
    body: JSON.stringify({ name: 'x' }),
  });
  check('Perfil inválido é recusado', profileInvalid.status === 400, 'HTTP ' + profileInvalid.status);

  const profileSaved = await call('/api/auth/perfil', {
    method: 'PATCH', headers: { Origin: BASE, 'Content-Type': 'application/json', Cookie: customerCookie },
    body: JSON.stringify({ name: 'Cliente Editado', phone: '14988887777' }),
  });
  const meAfterProfile = await call('/api/auth/me', { headers: { Cookie: customerCookie } });
  check(
    'Edição de perfil válida',
    profileSaved.status === 200 && meAfterProfile.json?.user?.name === 'Cliente Editado' && meAfterProfile.json?.user?.phone === '14988887777',
    'HTTP ' + profileSaved.status + ', nome=' + (meAfterProfile.json?.user?.name ?? '-') + ', telefone=' + (meAfterProfile.json?.user?.phone ?? '-'),
  );

  // Redefinição assistida pela equipe, com auditoria e sessões encerradas.
  const resetNoAuth = await call('/api/admin/contas/senha', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: customerEmail, newPassword: 'reset-senha-789' }),
  });
  check('Redefinição de senha exige admin', resetNoAuth.status === 401, 'HTTP ' + resetNoAuth.status);

  const resetMissing = await call('/api/admin/contas/senha', {
    method: 'POST', headers: admin,
    body: JSON.stringify({ email: 'nao-existe.' + Date.now() + '@example.com', newPassword: 'reset-senha-789' }),
  });
  check('Redefinição de conta inexistente retorna 404', resetMissing.status === 404, 'HTTP ' + resetMissing.status + ' ' + (resetMissing.json?.error ?? ''));

  const reset = await call('/api/admin/contas/senha', {
    method: 'POST', headers: admin,
    body: JSON.stringify({ email: customerEmail, newPassword: 'reset-senha-789' }),
  });
  check('Redefinição de senha pela equipe', reset.status === 200 && reset.json?.user?.email === customerEmail, 'HTTP ' + reset.status + ', encerradas=' + (reset.json?.sessionsRevoked ?? '-'));

  const oldLogin = await call('/api/auth/login', {
    method: 'POST', headers: { Origin: BASE, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: customerEmail, password: customerPassword }),
  });
  check('Senha anterior à redefinição não funciona', oldLogin.status === 401, 'HTTP ' + oldLogin.status);

  const resetInvalid = await call('/api/admin/contas/senha', {
    method: 'POST', headers: admin,
    body: JSON.stringify({ email: customerEmail, newPassword: '123' }),
  });
  check('Redefinição com senha curta é recusada', resetInvalid.status === 400, 'HTTP ' + resetInvalid.status);

  const resetAgain = await call('/api/admin/contas/senha', {
    method: 'POST', headers: admin,
    body: JSON.stringify({ email: customerEmail, newPassword: 'reset-senha-789' }),
  });
  // Sem sessões ativas desde a primeira redefinição: nada a revogar, mas a operação repete com sucesso.
  check('Redefinição repetida funciona', resetAgain.status === 200 && resetAgain.json?.sessionsRevoked === 0, 'HTTP ' + resetAgain.status + ', encerradas=' + (resetAgain.json?.sessionsRevoked ?? '-'));

  const auditNoAuth = await call('/api/admin/auditoria');
  check('Auditoria de contas exige admin', auditNoAuth.status === 401, 'HTTP ' + auditNoAuth.status);

  const audit = await call('/api/admin/auditoria', { headers: admin });
  const auditEntry = (audit.json?.entries ?? []).find(
    (item) => item.action === 'password-reset' && item.targetEmail === customerEmail,
  );
  check(
    'Auditoria de contas lista a redefinição',
    audit.status === 200 && !!auditEntry && typeof auditEntry.createdAt === 'string' && auditEntry.targetName.length > 0,
    'HTTP ' + audit.status + ', registros=' + (audit.json?.entries ?? []).length +
      ', alvo=' + (auditEntry?.targetEmail ?? '-') + ', autor=' + (auditEntry?.actor ?? '-'),
  );

  const auditFirstPage = await call('/api/admin/auditoria?limite=2&offset=0', { headers: admin });
  const auditSecondPage = await call('/api/admin/auditoria?limite=2&offset=2', { headers: admin });
  const auditFirstIds = (auditFirstPage.json?.entries ?? []).map((item) => item.id);
  const auditSecondIds = (auditSecondPage.json?.entries ?? []).map((item) => item.id);
  check(
    'Paginação da auditoria com limite e offset',
    auditFirstPage.status === 200 && auditFirstIds.length === 2 && (auditFirstPage.json?.total ?? 0) > 2 &&
      auditSecondIds.length === 2 && auditSecondIds.every((id) => !auditFirstIds.includes(id)) &&
      auditSecondPage.json?.total === auditFirstPage.json?.total,
    'total=' + auditFirstPage.json?.total + ', pág1=' + auditFirstIds.length + ', pág2=' + auditSecondIds.length,
  );

  const auditBeyond = await call('/api/admin/auditoria?limite=5&offset=100000', { headers: admin });
  check(
    'Offset além da auditoria devolve lista vazia',
    auditBeyond.status === 200 && (auditBeyond.json?.entries ?? []).length === 0 && (auditBeyond.json?.total ?? 0) > 0,
    'HTTP ' + auditBeyond.status + ', total=' + (auditBeyond.json?.total ?? '-'),
  );

  const filteredAudit = await call('/api/admin/auditoria?action=password-reset&limite=5', { headers: admin });
  const filteredEntries = filteredAudit.json?.entries ?? [];
  check(
    'Filtro de auditoria por ação',
    filteredAudit.status === 200 && filteredEntries.length > 0 &&
      filteredEntries.every((item) => item.action === 'password-reset') &&
      (filteredAudit.json?.actions ?? []).some((item) => item.action === 'password-reset' && item.count >= filteredEntries.length),
    'HTTP ' + filteredAudit.status + ', entradas=' + filteredEntries.length + ', total=' + (filteredAudit.json?.total ?? '-'),
  );

  const unknownAction = await call('/api/admin/auditoria?action=nao-existe', { headers: admin });
  check(
    'Ação desconhecida na auditoria devolve lista vazia',
    unknownAction.status === 200 && (unknownAction.json?.entries ?? []).length === 0 && unknownAction.json?.total === 0,
    'HTTP ' + unknownAction.status + ', total=' + (unknownAction.json?.total ?? '-'),
  );

  const emptyPeriod = await call('/api/admin/auditoria?from=2020-01-01&to=2020-01-02', { headers: admin });
  check(
    'Período sem ações devolve lista vazia',
    emptyPeriod.status === 200 && (emptyPeriod.json?.entries ?? []).length === 0 &&
      emptyPeriod.json?.total === 0 && (emptyPeriod.json?.actions ?? []).length === 0,
    'HTTP ' + emptyPeriod.status + ', total=' + (emptyPeriod.json?.total ?? '-'),
  );

  const openPeriod = await call('/api/admin/auditoria?from=2020-01-01', { headers: admin });
  const unfilteredAudit = await call('/api/admin/auditoria', { headers: admin });
  check(
    'Período aberto inclui todas as ações',
    openPeriod.status === 200 && openPeriod.json?.total === unfilteredAudit.json?.total && (openPeriod.json?.total ?? 0) > 0,
    'HTTP ' + openPeriod.status + ', total=' + (openPeriod.json?.total ?? '-') + ', sem filtro=' + (unfilteredAudit.json?.total ?? '-'),
  );

  const invalidPeriod = await call('/api/admin/auditoria?from=2026-13-99', { headers: admin });
  check('Data inválida no período é recusada', invalidPeriod.status === 400, 'HTTP ' + invalidPeriod.status);

  const auditCsv = await call('/api/admin/auditoria?format=csv&action=password-reset', { headers: admin });
  const auditCsvLines = auditCsv.text.replace(/^\uFEFF/, '').split('\r\n');
  check(
    'Exportação CSV da auditoria',
    auditCsv.status === 200 && (auditCsv.headers.get('content-type') ?? '').includes('text/csv') &&
      auditCsvLines[0] === 'data;acao;autor;conta;email' && auditCsvLines.length > 1 &&
      auditCsvLines.slice(1).every((line) => line.includes('Redefinição de senha')),
    'HTTP ' + auditCsv.status + ', linhas=' + auditCsvLines.length,
  );

  const auditCsvEmptyPeriod = await call('/api/admin/auditoria?format=csv&from=2020-01-01&to=2020-01-02', { headers: admin });
  const auditCsvEmptyLines = auditCsvEmptyPeriod.text.replace(/^\uFEFF/, '').split('\r\n');
  check(
    'CSV da auditoria respeita o período',
    auditCsvEmptyPeriod.status === 200 && auditCsvEmptyLines.length === 1,
    'HTTP ' + auditCsvEmptyPeriod.status + ', linhas=' + auditCsvEmptyLines.length,
  );

  const auditCsvNoAuth = await call('/api/admin/auditoria?format=csv');
  check('CSV da auditoria exige admin', auditCsvNoAuth.status === 401, 'HTTP ' + auditCsvNoAuth.status);

  const newLogin = await call('/api/auth/login', {
    method: 'POST', headers: { Origin: BASE, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: customerEmail, password: 'reset-senha-789' }),
  });
  customerCookie = (newLogin.headers.get('set-cookie') ?? '').match(/meqe_user=[^;]+/)?.[0] ?? customerCookie;
  customerPassword = 'reset-senha-789';
  check('Login com a senha redefinida', newLogin.status === 200, 'HTTP ' + newLogin.status);

  if (withDb && reset.json?.user?.id) {
    const audit = await withDb((db) => db.query('SELECT COUNT(*)::int AS n FROM cinema_account_audit WHERE target_user_id = $1 AND action = $2', [reset.json.user.id, 'password-reset']));
    check('Redefinição registrada na auditoria', audit.rows[0].n >= 1, 'registros=' + audit.rows[0].n);
  }

  const wrongPassword = await call('/api/auth/login', {
    method: 'POST', headers: { Origin: BASE, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: customerEmail, password: 'senha-errada-123' }),
  });
  check('Login com senha errada é recusado', wrongPassword.status === 401, 'HTTP ' + wrongPassword.status);

  const customerLogin = await call('/api/auth/login', {
    method: 'POST', headers: { Origin: BASE, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: customerEmail, password: customerPassword }),
  });
  const customerLoginCookie = (customerLogin.headers.get('set-cookie') ?? '').match(/meqe_user=[^;]+/)?.[0] ?? '';
  check('Login de cliente', customerLogin.status === 200 && customerLoginCookie !== '', 'HTTP ' + customerLogin.status);

  const customerLogout = await call('/api/auth/logout', { method: 'POST', headers: { Origin: BASE, Cookie: customerLoginCookie } });
  const afterLogout = await call('/api/auth/me', { headers: { Cookie: customerLoginCookie } });
  check('Logout revoga a sessão da conta', customerLogout.status === 200 && afterLogout.json?.user === null, 'logout ' + customerLogout.status + ', me=' + JSON.stringify(afterLogout.json?.user));

  const adminEmail = 'equipe.' + Date.now() + '@example.com';
  const adminAccount = await call('/api/admin/contas', {
    method: 'POST', headers: admin,
    body: JSON.stringify({ name: 'Equipe Teste', email: adminEmail, password: 'senha-admin-123' }),
  });
  check('Criar conta de administrador', adminAccount.status === 201 && adminAccount.json?.user?.role === 'admin', 'HTTP ' + adminAccount.status);

  const auditAfterCreate = await call('/api/admin/auditoria', { headers: admin });
  const createdAudit = (auditAfterCreate.json?.entries ?? []).find(
    (item) => item.action === 'account-created' && item.targetEmail === adminEmail,
  );
  check(
    'Criação de administrador registrada na auditoria',
    auditAfterCreate.status === 200 && !!createdAudit,
    'HTTP ' + auditAfterCreate.status + ', alvo=' + (createdAudit?.targetEmail ?? '-') + ', autor=' + (createdAudit?.actor ?? '-'),
  );

  const accountsNoAuth = await call('/api/admin/contas');
  check('Listagem de contas exige admin', accountsNoAuth.status === 401, 'HTTP ' + accountsNoAuth.status);

  const accountsAsCustomer = await call('/api/admin/contas', { headers: { Cookie: customerCookie } });
  check('Cliente não lista contas', accountsAsCustomer.status === 401, 'HTTP ' + accountsAsCustomer.status);

  const accountsList = await call('/api/admin/contas', { headers: admin });
  const listedAdmin = (accountsList.json?.accounts ?? []).find((item) => item.email === adminEmail);
  check(
    'Listagem de contas com nome, papel e data',
    accountsList.status === 200 && listedAdmin?.role === 'admin' && listedAdmin?.name === 'Equipe Teste' &&
      typeof listedAdmin?.createdAt === 'string',
    'HTTP ' + accountsList.status + ', contas=' + (accountsList.json?.accounts ?? []).length +
      ', alvo=' + JSON.stringify(listedAdmin ? { nome: listedAdmin.name, papel: listedAdmin.role } : null),
  );

  const listedCustomer = (accountsList.json?.accounts ?? []).find((item) => item.email === customerEmail);
  check(
    'Sessões ativas por conta na listagem',
    typeof listedAdmin?.activeSessions === 'number' && (listedCustomer?.activeSessions ?? 0) >= 1,
    'cliente=' + (listedCustomer?.activeSessions ?? '-') + ', admin=' + (listedAdmin?.activeSessions ?? '-'),
  );

  const accountRoles = new Set((accountsList.json?.accounts ?? []).map((item) => item.role));
  check(
    'Listagem de contas inclui equipe e clientes',
    accountRoles.has('admin') && accountRoles.has('customer'),
    'papéis=' + [...accountRoles].join(','),
  );

  const firstPage = await call('/api/admin/contas?limite=2&offset=0', { headers: admin });
  const secondPage = await call('/api/admin/contas?limite=2&offset=2', { headers: admin });
  const firstIds = (firstPage.json?.accounts ?? []).map((item) => item.id);
  const secondIds = (secondPage.json?.accounts ?? []).map((item) => item.id);
  check(
    'Paginação de contas com limite e offset',
    firstPage.status === 200 && firstIds.length === 2 && typeof firstPage.json?.total === 'number' && firstPage.json.total > 2 &&
      secondIds.length === 2 && secondIds.every((id) => !firstIds.includes(id)) && secondPage.json?.total === firstPage.json?.total,
    'total=' + firstPage.json?.total + ', pág1=' + firstIds.length + ', pág2=' + secondIds.length +
      ', sem repetição=' + secondIds.every((id) => !firstIds.includes(id)),
  );

  const beyondPage = await call('/api/admin/contas?limite=5&offset=100000', { headers: admin });
  check(
    'Offset além do total devolve lista vazia',
    beyondPage.status === 200 && (beyondPage.json?.accounts ?? []).length === 0 && (beyondPage.json?.total ?? 0) > 0,
    'HTTP ' + beyondPage.status + ', total=' + (beyondPage.json?.total ?? '-'),
  );

  const searchByEmail = await call('/api/admin/contas?q=' + encodeURIComponent(customerEmail), { headers: admin });
  const searchRows = searchByEmail.json?.accounts ?? [];
  check(
    'Busca de contas no servidor',
    searchByEmail.status === 200 && searchRows.length === 1 && searchRows[0]?.email === customerEmail &&
      (searchByEmail.json?.counts?.all ?? 0) >= 1,
    'HTTP ' + searchByEmail.status + ', resultados=' + searchRows.length,
  );

  const onlyTeam = await call('/api/admin/contas?role=admin', { headers: admin });
  const teamRows = onlyTeam.json?.accounts ?? [];
  check(
    'Filtro de papel no servidor',
    onlyTeam.status === 200 && teamRows.length > 0 && teamRows.every((item) => item.role === 'admin') &&
      (onlyTeam.json?.counts?.customer ?? 0) > 0 && onlyTeam.json?.counts?.admin === onlyTeam.json?.total,
    'HTTP ' + onlyTeam.status + ', equipe=' + teamRows.length + '/' + (onlyTeam.json?.total ?? '-') +
      ', clientes=' + (onlyTeam.json?.counts?.customer ?? '-'),
  );

  const wildcardSearch = await call('/api/admin/contas?q=' + encodeURIComponent('%'), { headers: admin });
  check(
    'Busca escapa curingas do LIKE',
    wildcardSearch.status === 200 && (wildcardSearch.json?.accounts ?? []).length === 0,
    'HTTP ' + wildcardSearch.status + ', resultados=' + (wildcardSearch.json?.accounts ?? []).length,
  );

  const byName = await call('/api/admin/contas?sort=name&limite=5', { headers: admin });
  const nameRows = (byName.json?.accounts ?? []).map((item) => item.name);
  const collator = new Intl.Collator('pt-BR');
  const sortedByName = nameRows.every((name, index) => index === 0 || collator.compare(nameRows[index - 1], name) <= 0);
  check(
    'Ordenação de contas por nome',
    byName.status === 200 && nameRows.length === 5 && sortedByName,
    'nomes=' + nameRows.join(' | '),
  );

  const byRole = await call('/api/admin/contas?sort=role&limite=5', { headers: admin });
  const roleRows = (byRole.json?.accounts ?? []).map((item) => item.role);
  const teamFirst = roleRows.indexOf('customer') === -1 || roleRows.lastIndexOf('admin') < roleRows.indexOf('customer');
  check(
    'Ordenação de contas por papel',
    byRole.status === 200 && roleRows.length === 5 && teamFirst,
    'papéis=' + roleRows.join(','),
  );

  const recentDefault = await call('/api/admin/contas?limite=3', { headers: admin });
  const recentDates = (recentDefault.json?.accounts ?? []).map((item) => item.createdAt);
  check(
    'Ordenação padrão por mais recentes',
    recentDefault.status === 200 && recentDates.every((date, index) => index === 0 || recentDates[index - 1] >= date),
    'datas=' + recentDates.join(','),
  );

  const accountsCsv = await call('/api/admin/contas?format=csv&role=admin', { headers: admin });
  const accountsCsvLines = accountsCsv.text.replace(/^\uFEFF/, '').split('\r\n');
  const accountCsvRoles = accountsCsvLines.slice(1).map((line) => line.split(';')[2]);
  check(
    'CSV de contas respeita o papel',
    accountsCsv.status === 200 && accountsCsvLines[0] === 'nome;email;papel;criada_em;sessoes_ativas' &&
      accountCsvRoles.length > 0 && accountCsvRoles.every((role) => role === 'equipe'),
    'linhas=' + accountCsvRoles.length + ', papéis=' + [...new Set(accountCsvRoles)].join(','),
  );

  const accountsCsvSearch = await call('/api/admin/contas?format=csv&q=' + encodeURIComponent(customerEmail), { headers: admin });
  const accountsCsvSearchLines = accountsCsvSearch.text.replace(/^\uFEFF/, '').split('\r\n');
  check(
    'CSV de contas respeita a busca',
    accountsCsvSearch.status === 200 && accountsCsvSearchLines.length === 2 && accountsCsvSearchLines[1].includes(customerEmail),
    'linhas=' + (accountsCsvSearchLines.length - 1),
  );

  const customerCsvSessions = (accountsCsvSearchLines[1] ?? '').split(';')[4];
  check(
    'CSV de contas inclui as sessões ativas',
    accountsCsvSearch.status === 200 && Number(customerCsvSessions) >= 1,
    'sessoes=' + (customerCsvSessions ?? '-'),
  );

  const accountsCsvNoAuth = await call('/api/admin/contas?format=csv');
  check('CSV de contas exige admin', accountsCsvNoAuth.status === 401, 'HTTP ' + accountsCsvNoAuth.status);

  // Papel da conta: promoção e rebaixamento pela equipe, com auditoria.
  const customerId = customerSession.json?.user?.id ?? '';
  const roleNoAuth = await call('/api/admin/contas/' + customerId, {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ role: 'admin' }),
  });
  check('Alteração de papel exige admin', roleNoAuth.status === 401, 'HTTP ' + roleNoAuth.status);

  const roleInvalid = await call('/api/admin/contas/' + customerId, {
    method: 'PATCH', headers: admin, body: JSON.stringify({ role: 'owner' }),
  });
  check('Papel inválido é recusado', roleInvalid.status === 400, 'HTTP ' + roleInvalid.status);

  const promoted = await call('/api/admin/contas/' + customerId, {
    method: 'PATCH', headers: admin, body: JSON.stringify({ role: 'admin' }),
  });
  check('Promover conta a administrador', promoted.status === 200 && promoted.json?.user?.role === 'admin', 'HTTP ' + promoted.status);

  const promotedList = await call('/api/admin/contas', { headers: admin });
  const promotedInList = (promotedList.json?.accounts ?? []).find((item) => item.id === customerId);
  check('Papel promovido aparece na listagem', promotedInList?.role === 'admin', 'papel=' + (promotedInList?.role ?? '-'));

  const promoteAudit = await call('/api/admin/auditoria', { headers: admin });
  const promoteEntry = (promoteAudit.json?.entries ?? []).find(
    (item) => item.action === 'role-promoted' && item.targetEmail === customerEmail,
  );
  check('Promoção registrada na auditoria', !!promoteEntry, 'alvo=' + (promoteEntry?.targetEmail ?? '-'));

  const demoted = await call('/api/admin/contas/' + customerId, {
    method: 'PATCH', headers: admin, body: JSON.stringify({ role: 'customer' }),
  });
  check('Rebaixar administrador a cliente', demoted.status === 200 && demoted.json?.user?.role === 'customer', 'HTTP ' + demoted.status);

  // Exclusão de conta: só sem pedidos, com auditoria preservada após a conta sumir.
  const accountDeleteNoAuth = await call('/api/admin/contas/' + customerId, { method: 'DELETE' });
  check('Exclusão de conta exige admin', accountDeleteNoAuth.status === 401, 'HTTP ' + accountDeleteNoAuth.status);

  const disposableEmail = 'descartavel.' + Date.now() + '@example.com';
  const disposable = await call('/api/admin/contas', {
    method: 'POST', headers: admin,
    body: JSON.stringify({ name: 'Conta Descartável', email: disposableEmail, password: 'senha-descartavel-123' }),
  });
  const disposableId = disposable.json?.user?.id ?? '';
  const disposableDeleted = await call('/api/admin/contas/' + disposableId, { method: 'DELETE', headers: admin });
  check(
    'Excluir conta sem pedidos',
    disposable.status === 201 && disposableDeleted.status === 200 && disposableDeleted.json?.deleted === true,
    'HTTP ' + disposableDeleted.status,
  );

  const accountsAfterDelete = await call('/api/admin/contas', { headers: admin });
  const disposableStillListed = (accountsAfterDelete.json?.accounts ?? []).some((item) => item.email === disposableEmail);
  check('Conta excluída some da listagem', !disposableStillListed, 'presente=' + disposableStillListed);

  const auditAfterDelete = await call('/api/admin/auditoria', { headers: admin });
  const deleteEntry = (auditAfterDelete.json?.entries ?? []).find(
    (item) => item.action === 'account-deleted' && item.targetEmail === disposableEmail,
  );
  check(
    'Exclusão registrada na auditoria',
    !!deleteEntry,
    'alvo=' + (deleteEntry?.targetEmail ?? '-') + ', nome=' + (deleteEntry?.targetName ?? '-'),
  );

  // A janela de tentativas acumulou logins dos testes anteriores; zera antes do login da conta admin.
  if (withDb) {
    await sleep(11_000);
    await withDb((db) => db.query('DELETE FROM cinema_admin_login_rate_limits'));
  }

  const adminLoginAccount = await call('/api/auth/login', {
    method: 'POST', headers: { Origin: BASE, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: adminEmail, password: 'senha-admin-123' }),
  });
  const adminAccountCookie = (adminLoginAccount.headers.get('set-cookie') ?? '').match(/meqe_user=[^;]+/)?.[0] ?? '';
  const adminViaAccount = await call('/api/admin/sessoes', { headers: { Cookie: adminAccountCookie } });
  check('Admin autenticado por conta', adminLoginAccount.status === 200 && adminViaAccount.status === 200, 'login ' + adminLoginAccount.status + ', acesso ' + adminViaAccount.status);

  const adminProfile = await call('/api/auth/perfil', {
    method: 'PATCH', headers: { Origin: BASE, 'Content-Type': 'application/json', Cookie: adminAccountCookie },
    body: JSON.stringify({ name: 'Equipe Editada', phone: '14977775555' }),
  });
  const adminMe = await call('/api/auth/me', { headers: { Cookie: adminAccountCookie } });
  check(
    'Perfil do admin editável',
    adminProfile.status === 200 && adminMe.json?.user?.name === 'Equipe Editada' && adminMe.json?.user?.role === 'admin',
    'HTTP ' + adminProfile.status + ', nome=' + (adminMe.json?.user?.name ?? '-') + ', papel=' + (adminMe.json?.user?.role ?? '-'),
  );

  const selfRole = await call('/api/admin/contas/' + (adminMe.json?.user?.id ?? ''), {
    method: 'PATCH', headers: { Origin: BASE, 'Content-Type': 'application/json', Cookie: adminAccountCookie },
    body: JSON.stringify({ role: 'customer' }),
  });
  check(
    'Admin não altera o próprio papel',
    selfRole.status === 409 && selfRole.json?.error === 'SELF_ROLE_CHANGE',
    'HTTP ' + selfRole.status + ' ' + (selfRole.json?.error ?? ''),
  );

  const selfDelete = await call('/api/admin/contas/' + (adminMe.json?.user?.id ?? ''), {
    method: 'DELETE', headers: { Origin: BASE, Cookie: adminAccountCookie },
  });
  check(
    'Admin não exclui a própria conta',
    selfDelete.status === 409 && selfDelete.json?.error === 'SELF_ACCOUNT_DELETE',
    'HTTP ' + selfDelete.status + ' ' + (selfDelete.json?.error ?? ''),
  );

  const sessionLogin = await call('/api/admin/auth', {
    method: 'POST',
    headers: { Origin: BASE, 'Content-Type': 'application/json' },
    body: JSON.stringify({ token: TOKEN }),
  });
  const setCookie = sessionLogin.headers.get('set-cookie') ?? '';
  const cookieValue = (setCookie.match(/meqe_admin=[^;]+/) ?? [])[0] ?? '';
  check(
    'Login por cookie (interface)',
    sessionLogin.status === 200 && /HttpOnly/i.test(setCookie) && /SameSite=Strict/i.test(setCookie) && cookieValue !== '',
    'HTTP ' + sessionLogin.status + ', HttpOnly=' + /HttpOnly/i.test(setCookie) + ', SameSite=Strict=' + /SameSite=Strict/i.test(setCookie),
  );

  const viaCookie = await call('/api/admin/sessoes', { headers: { Cookie: cookieValue } });
  check('Admin autenticado pelo cookie', viaCookie.status === 200 && Array.isArray(viaCookie.json?.screenings), 'HTTP ' + viaCookie.status);

  const badLogin = await call('/api/admin/auth', {
    method: 'POST',
    headers: { Origin: BASE, 'Content-Type': 'application/json' },
    body: JSON.stringify({ token: 'x'.repeat(40) }),
  });
  check('Token inválido retorna 401', badLogin.status === 401, 'HTTP ' + badLogin.status);

  const logout = await call('/api/admin/auth', { method: 'DELETE', headers: { Origin: BASE, Cookie: cookieValue } });
  const clearedCookie = logout.headers.get('set-cookie') ?? '';
  check(
    'Logout limpa o cookie',
    logout.status === 200 && /meqe_admin=;/.test(clearedCookie) && /Max-Age=0/i.test(clearedCookie),
    'HTTP ' + logout.status + ', ' + clearedCookie.slice(0, 50),
  );
  const reuse = await call('/api/admin/sessoes', { headers: { Cookie: cookieValue } });
  check('Cookie revogado após logout', reuse.status === 401, 'HTTP ' + reuse.status);

  const csv = await call('/api/admin/pedidos?format=csv', { headers: admin });
  const csvLines = csv.text.replace(/^\uFEFF/, '').split('\r\n');
  check(
    'Exportação CSV autenticada',
    csv.status === 200 && csvLines[0].startsWith('codigo;status;filme') && csvLines.length > 1,
    'HTTP ' + csv.status + ', ' + csv.text.length + ' bytes, linhas=' + csvLines.length,
  );
  const csvEmptyPeriod = await call('/api/admin/pedidos?format=csv&from=2020-01-01&to=2020-01-02', { headers: admin });
  const csvEmptyLines = csvEmptyPeriod.text.replace(/^\uFEFF/, '').split('\r\n');
  check(
    'CSV de pedidos respeita os filtros',
    csvEmptyPeriod.status === 200 && csvEmptyLines.length === 1 && csvLines.length > 1,
    'linhas com período vazio=' + csvEmptyLines.length + ', sem filtro=' + csvLines.length,
  );
  const csvNoAuth = await call('/api/admin/pedidos?format=csv');
  check('CSV exige autenticação', csvNoAuth.status === 401, 'HTTP ' + csvNoAuth.status);

  const daily = await call('/api/admin/relatorio', { headers: admin });
  const diaSP = daily.json?.date ?? '';
  check(
    'Relatório do dia',
    daily.status === 200 && /^\d{4}-\d{2}-\d{2}$/.test(diaSP) && typeof daily.json?.revenueCents === 'number',
    'HTTP ' + daily.status + ' ' + JSON.stringify({ date: diaSP, receita: daily.json?.revenueCents, pagos: daily.json?.paidOrders, retirados: daily.json?.checkedInTickets }),
  );
  const dailyNoAuth = await call('/api/admin/relatorio');
  check('Relatório exige autenticação', dailyNoAuth.status === 401, 'HTTP ' + dailyNoAuth.status);
  const dailyInvalid = await call('/api/admin/relatorio?dia=2026-13-99', { headers: admin });
  check('Relatório recusa dia inválido', dailyInvalid.status === 400, 'HTTP ' + dailyInvalid.status);

  const weekly = await call('/api/admin/relatorio?dias=7', { headers: admin });
  check(
    'Relatório semanal agrega 7 dias',
    weekly.status === 200 && weekly.json?.days === 7 &&
      (weekly.json?.revenueCents ?? 0) >= (daily.json?.revenueCents ?? 0) &&
      (weekly.json?.paidOrders ?? 0) >= (daily.json?.paidOrders ?? 0),
    JSON.stringify({ date: weekly.json?.date, days: weekly.json?.days, receita: weekly.json?.revenueCents, pagos: weekly.json?.paidOrders }),
  );
  const reportCsv = await call('/api/admin/relatorio?format=csv&dias=7', { headers: admin });
  const reportLines = reportCsv.text.replace(/^\uFEFF/, '').split('\r\n');
  check(
    'Relatório CSV com uma linha por dia',
    reportCsv.status === 200 && (reportCsv.headers.get('content-type') ?? '').includes('text/csv') &&
      reportLines[0] === 'data;receita_centavos;pedidos_pagos;ingressos_pagos;pedidos_retirados;ingressos_retirados' && reportLines.length === 8,
    'HTTP ' + reportCsv.status + ', linhas=' + reportLines.length + ', primeira=' + (reportLines[1] ?? '-'),
  );
  const reportCsvNoAuth = await call('/api/admin/relatorio?format=csv');
  check('Relatório CSV exige autenticação', reportCsvNoAuth.status === 401, 'HTTP ' + reportCsvNoAuth.status);

  const weeklyInvalid = await call('/api/admin/relatorio?dias=0', { headers: admin });
  check('Relatório recusa período inválido', weeklyInvalid.status === 400, 'HTTP ' + weeklyInvalid.status);

  const dailyEmpty = await call('/api/admin/relatorio?dia=2020-01-01', { headers: admin });
  check(
    'Relatório de dia sem movimentação',
    dailyEmpty.status === 200 && dailyEmpty.json?.date === '2020-01-01' &&
      dailyEmpty.json?.revenueCents === 0 && dailyEmpty.json?.paidOrders === 0 && dailyEmpty.json?.checkedInTickets === 0,
    JSON.stringify(dailyEmpty.json),
  );

  const created = await createScreening();
  screeningId = created.json?.id ?? '';
  check('Criar sessão (admin)', created.status === 201 && !!screeningId, 'HTTP ' + created.status + ', id=' + screeningId);

  const opened = await call('/api/admin/sessoes/' + encodeURIComponent(screeningId), {
    method: 'PATCH', headers: admin, body: JSON.stringify({ salesEnabled: true }),
  });
  check('Abrir vendas (admin)', opened.status === 200 && opened.json?.salesEnabled === true, 'HTTP ' + opened.status + ' ' + opened.text);

  // Segurança da API: origem, formato, tamanho e chave de idempotência.
  const badOrigin = await call('/api/pedidos', {
    method: 'POST',
    headers: { Origin: 'https://malicioso.example', 'Content-Type': 'application/json', 'Idempotency-Key': randomUUID() },
    body: JSON.stringify({ screeningId, seats: [{ seat: 'A1', type: 'full', halfConfirmed: false }], buyer: { name: 'Teste', phone: '14999999999' }, dataNoticeAccepted: true }),
  });
  check('Origem não autorizada é recusada', badOrigin.status === 403, 'HTTP ' + badOrigin.status + ' ' + (badOrigin.json?.error ?? ''));

  const badJson = await call('/api/pedidos', {
    method: 'POST',
    headers: { Origin: BASE, 'Content-Type': 'application/json', 'Idempotency-Key': randomUUID() },
    body: '{isto não é json',
  });
  check('JSON inválido é recusado', badJson.status === 400, 'HTTP ' + badJson.status);

  const badType = await call('/api/pedidos', {
    method: 'POST',
    headers: { Origin: BASE, 'Content-Type': 'text/plain', 'Idempotency-Key': randomUUID() },
    body: '{"x":1}',
  });
  check('Content-Type errado é recusado', badType.status === 400, 'HTTP ' + badType.status);

  const badKey = await call('/api/pedidos', {
    method: 'POST',
    headers: { Origin: BASE, 'Content-Type': 'application/json', 'Idempotency-Key': 'nao-e-uuid' },
    body: JSON.stringify({ screeningId, seats: [{ seat: 'A1', type: 'full', halfConfirmed: false }], buyer: { name: 'Teste', phone: '14999999999' }, dataNoticeAccepted: true }),
  });
  check('Idempotency-Key inválida é recusada', badKey.status === 400, 'HTTP ' + badKey.status);

  const tooBig = await call('/api/pedidos', {
    method: 'POST',
    headers: { Origin: BASE, 'Content-Type': 'application/json', 'Idempotency-Key': randomUUID() },
    body: JSON.stringify({ screeningId, seats: [], buyer: { name: 'x'.repeat(20_000), phone: '14999999999' }, dataNoticeAccepted: true }),
  });
  check('Corpo acima do limite é recusado', tooBig.status === 413, 'HTTP ' + tooBig.status);

  const descartavel = await createScreening();
  const descartavelId = descartavel.json?.id ?? '';
  const seatsEdit = await call('/api/admin/sessoes/' + encodeURIComponent(descartavelId) + '/assentos', {
    method: 'PUT', headers: admin, body: JSON.stringify({ seats: ['A1', 'A2', 'B1', 'PCD-1'] }),
  });
  check('Editar mapa de sessão sem pedidos', seatsEdit.status === 200 && seatsEdit.json?.seatCapacity === 4, 'HTTP ' + seatsEdit.status + ', capacidade=' + (seatsEdit.json?.seatCapacity ?? '-'));
  const seatsBad = await call('/api/admin/sessoes/' + encodeURIComponent(descartavelId) + '/assentos', {
    method: 'PUT', headers: admin, body: JSON.stringify({ seats: ['1A'] }),
  });
  check('Mapa inválido é recusado', seatsBad.status === 400, 'HTTP ' + seatsBad.status);
  const seatsNoAuth = await call('/api/admin/sessoes/' + encodeURIComponent(descartavelId) + '/assentos', {
    method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ seats: ['A1'] }),
  });
  check('Mapa exige autenticação', seatsNoAuth.status === 401, 'HTTP ' + seatsNoAuth.status);

  const deleted = await call('/api/admin/sessoes/' + encodeURIComponent(descartavelId), { method: 'DELETE', headers: admin });
  check('Excluir sessão sem pedidos', deleted.status === 200 && descartavelId !== screeningId, 'HTTP ' + deleted.status + ', id=' + descartavelId);
  const deletedMap = await call('/api/sessoes/' + encodeURIComponent(descartavelId) + '/assentos');
  check('Sessão excluída não existe mais', deletedMap.status === 404, 'HTTP ' + deletedMap.status);
  const deletedAgain = await call('/api/admin/sessoes/' + encodeURIComponent(descartavelId), { method: 'DELETE', headers: admin });
  check('Excluir sessão inexistente retorna 404', deletedAgain.status === 404, 'HTTP ' + deletedAgain.status);

  const badSales = await call('/api/admin/sessoes/' + encodeURIComponent(screeningId), {
    method: 'PATCH', headers: admin, body: JSON.stringify({ salesEnabled: 'sim' }),
  });
  check('PATCH de sessão com corpo inválido', badSales.status === 400, 'HTTP ' + badSales.status + ' ' + (badSales.json?.error ?? ''));

  const missingScreening = await call('/api/admin/sessoes/01-01-2031-20h00', {
    method: 'PATCH', headers: admin, body: JSON.stringify({ salesEnabled: false }),
  });
  check('Sessão inexistente retorna 404', missingScreening.status === 404, 'HTTP ' + missingScreening.status + ' ' + (missingScreening.json?.error ?? ''));

  const onzeAssentos = await call('/api/pedidos', {
    method: 'POST',
    headers: { Origin: BASE, 'Content-Type': 'application/json', 'Idempotency-Key': randomUUID() },
    body: JSON.stringify({
      screeningId,
      seats: Array.from({ length: 11 }, (_, index) => ({ seat: 'A' + (index + 1), type: 'full', halfConfirmed: false })),
      buyer: { name: 'Teste E2E', phone: '14999999999' },
      dataNoticeAccepted: true,
    }),
  });
  check('Limite de 10 assentos por reserva', onzeAssentos.status === 400, 'HTTP ' + onzeAssentos.status + ' ' + (onzeAssentos.json?.message ?? ''));

  const edited = await call('/api/admin/sessoes/' + encodeURIComponent(screeningId), {
    method: 'PATCH', headers: admin,
    body: JSON.stringify({ title: 'Sessão E2E editada', startsAt: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000).toISOString() }),
  });
  check('Editar sessão (título e data)', edited.status === 200 && edited.json?.title === 'Sessão E2E editada', 'HTTP ' + edited.status + ', title=' + (edited.json?.title ?? '-'));

  const seatPage = await call('/sessao/' + encodeURIComponent(screeningId) + '/assentos');
  const ldScripts = [...seatPage.text.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)]
    .map((match) => { try { return JSON.parse(match[1]); } catch { return null; } })
    .filter(Boolean);
  const eventLd = ldScripts.find((item) => item['@type'] === 'Event');
  check(
    'JSON-LD da sessão (Event/Offer)',
    seatPage.status === 200 && eventLd?.name?.includes('Sessão E2E editada') &&
      typeof eventLd?.startDate === 'string' &&
      eventLd?.location?.['@type'] === 'MovieTheater' &&
      eventLd?.offers?.['@type'] === 'Offer' && eventLd?.offers?.price === '40.00' && eventLd?.offers?.priceCurrency === 'BRL',
    JSON.stringify({ nome: eventLd?.name, inicio: eventLd?.startDate, preco: eventLd?.offers?.price, moeda: eventLd?.offers?.priceCurrency }),
  );

  check(
    'Canonical da página de assentos',
    seatPage.text.includes('rel="canonical"') && seatPage.text.includes(screeningId),
    'canonical=' + seatPage.text.includes('rel="canonical"'),
  );
  const seatBreadcrumb = ldScripts.find((item) => item['@type'] === 'BreadcrumbList');
  check(
    'Breadcrumb da página de assentos',
    seatBreadcrumb?.itemListElement?.length === 2,
    'itens=' + (seatBreadcrumb?.itemListElement?.length ?? 0),
  );

  const managed = await call('/api/admin/sessoes', { headers: admin });
  const conferida = (managed.json?.screenings ?? []).find((item) => item.id === screeningId);
  check('Edição visível na lista admin', conferida?.title === 'Sessão E2E editada', 'title=' + (conferida?.title ?? '-'));

  // Precisa de folga: sessão iminente faria o PATCH falhar por vendas fechadas antes do conflito.
  const outraSessao = (managed.json?.screenings ?? []).find(
    (item) => item.id !== screeningId && new Date(item.startsAt).getTime() > Date.now() + 24 * 60 * 60 * 1000,
  );
  const conflito = await call('/api/admin/sessoes/' + encodeURIComponent(screeningId), {
    method: 'PATCH', headers: admin,
    body: JSON.stringify({ startsAt: outraSessao.startsAt }),
  });
  check('Conflito de horário é recusado', conflito.status === 409 && conflito.json?.error === 'SCREENING_CONFLICT', 'HTTP ' + conflito.status + ' ' + (conflito.json?.error ?? ''));

  const tituloCurto = await call('/api/admin/sessoes/' + encodeURIComponent(screeningId), {
    method: 'PATCH', headers: admin, body: JSON.stringify({ title: 'x' }),
  });
  check('Título inválido é recusado', tituloCurto.status === 400, 'HTTP ' + tituloCurto.status);

  const passado = await call('/api/admin/sessoes/' + encodeURIComponent(screeningId), {
    method: 'PATCH', headers: admin, body: JSON.stringify({ startsAt: '2020-01-01T20:00:00-03:00' }),
  });
  check('Data no passado é recusada', passado.status === 400, 'HTTP ' + passado.status);

  const schedule = await call('/api/sessoes');
  check('Sessão na programação pública', (schedule.json?.screenings ?? []).some((item) => item.id === screeningId), 'sessões=' + (schedule.json?.screenings ?? []).length);

  const map = await call('/api/sessoes/' + encodeURIComponent(screeningId) + '/assentos');
  const available = (map.json?.seats ?? []).filter((item) => item.available).length;
  check('Mapa de assentos', map.status === 200 && available === seats.length, 'HTTP ' + map.status + ', livres=' + available + '/' + seats.length);

  const key = randomUUID();
  const orderBody = JSON.stringify({
    screeningId,
    seats: [{ seat: 'A1', type: 'full', halfConfirmed: false }, { seat: 'A2', type: 'half', halfConfirmed: true }],
    buyer: { name: 'Teste E2E', phone: '14999999999', email: 'e2e@example.com' },
    dataNoticeAccepted: true,
  });
  const order = await call('/api/pedidos', {
    method: 'POST',
    headers: { Origin: BASE, 'Content-Type': 'application/json', 'Idempotency-Key': key },
    body: orderBody,
  });
  const orderId = order.json?.id ?? '';
  check('Criar pré-reserva', order.status < 300 && order.json?.status === 'held' && order.json?.totalCents === 6000, 'HTTP ' + order.status + ', id=' + orderId + ', total=' + order.json?.totalCents);

  const repeated = await call('/api/pedidos', {
    method: 'POST',
    headers: { Origin: BASE, 'Content-Type': 'application/json', 'Idempotency-Key': key },
    body: orderBody,
  });
  check('Idempotência (mesma chave)', repeated.json?.id === orderId && repeated.json?.reused === true, 'mesmo id=' + (repeated.json?.id === orderId) + ', reused=' + repeated.json?.reused);

  const publicOrder = await call('/api/pedidos/' + orderId);
  check('Consulta pública do pedido', publicOrder.status === 200 && publicOrder.json?.status === 'held' && (publicOrder.json?.items ?? []).length === 2, 'HTTP ' + publicOrder.status + ', status=' + publicOrder.json?.status + ', itens=' + (publicOrder.json?.items ?? []).length);

  const privadasPaginas = [
    ['/reserva/' + orderId, 'reserva do cliente'],
    ['/sessao/' + encodeURIComponent(screeningId) + '/ingressos?assentos=A1', 'ingressos'],
    ['/sessao/' + encodeURIComponent(screeningId) + '/checkout?itens=' + encodeURIComponent(JSON.stringify([{ seat: 'A1', type: 'full', halfConfirmed: false }])), 'checkout'],
  ];
  for (const [pagina, nome] of privadasPaginas) {
    const resposta = await call(pagina);
    check(
      'Noindex em ' + nome,
      resposta.status === 200 && resposta.text.includes('name="robots"') && resposta.text.includes('noindex'),
      'HTTP ' + resposta.status + ', noindex=' + resposta.text.includes('noindex'),
    );
  }

  const conflict = await call('/api/pedidos', {
    method: 'POST',
    headers: { Origin: BASE, 'Content-Type': 'application/json', 'Idempotency-Key': randomUUID() },
    body: JSON.stringify({ screeningId, seats: [{ seat: 'A1', type: 'full', halfConfirmed: false }], buyer: { name: 'Teste E2E', phone: '14999999999' }, dataNoticeAccepted: true }),
  });
  check('Assento ocupado é recusado', conflict.status === 409, 'HTTP ' + conflict.status + ' ' + (conflict.json?.error ?? ''));

  const quota = await call('/api/pedidos', {
    method: 'POST',
    headers: { Origin: BASE, 'Content-Type': 'application/json', 'Idempotency-Key': randomUUID() },
    body: JSON.stringify({
      screeningId,
      seats: ['B1', 'B2', 'B3', 'B4'].map((seat) => ({ seat, type: 'half', halfConfirmed: true })),
      buyer: { name: 'Teste E2E', phone: '14999999999' },
      dataNoticeAccepted: true,
    }),
  });
  check('Cota de meia-entrada é respeitada', quota.status === 409 && quota.json?.error === 'HALF_QUOTA_EXCEEDED', 'HTTP ' + quota.status + ' ' + (quota.json?.error ?? ''));

  // Expiração: zera a janela de rate limit, cria uma pré-reserva, força o vencimento no banco e
  // comprova que o mapa volta a oferecer os assentos e o pedido aparece como expirado.
  if (!withDb) {
    console.log('SKIP | Pré-reserva expirada libera assentos | defina DATABASE_URL para rodar este cenário');
  } else {
    try {
      // O pool do servidor libera conexões ociosas em 10s; esperar evita disputar o socket único do PGlite.
      await sleep(11_000);
      // A janela de rate limit é zerada antes do cenário; a conexão fecha antes do HTTP.
      await withDb((db) => db.query('DELETE FROM cinema_reservation_rate_limits'));
      // O pool do servidor pode ter perdido a conexão enquanto a externa esteve aberta: um GET o reconecta.
      await call('/api/sessoes');
      const expiryKey = randomUUID();
      const expiryBody = JSON.stringify({
        screeningId,
        seats: [{ seat: 'B1', type: 'full', halfConfirmed: false }, { seat: 'B2', type: 'full', halfConfirmed: false }],
        buyer: { name: 'Teste E2E', phone: '14999999999' },
        dataNoticeAccepted: true,
      });
      const expiring = await call('/api/pedidos', {
        method: 'POST',
        headers: { Origin: BASE, 'Content-Type': 'application/json', 'Idempotency-Key': expiryKey, Cookie: customerCookie },
        body: expiryBody,
      });
      if (expiring.status >= 300) {
        check('Pré-reserva expirada libera assentos', false, 'não criou a pré-reserva: HTTP ' + expiring.status + ' ' + (expiring.json?.error ?? ''));
      } else {
        // O POST anterior deixou o pool do servidor quente; espera ele liberar antes de usar o socket.
        await sleep(11_000);
        await withDb(async (db) => {
          await db.query("UPDATE cinema_orders SET expires_at = NOW() - INTERVAL '1 minute' WHERE id = $1", [expiring.json.id]);
          await db.query("UPDATE cinema_seats SET hold_expires_at = NOW() - INTERVAL '1 minute' WHERE reservation_order_id = $1", [expiring.json.id]);
        });
        const mapAfter = await call('/api/sessoes/' + encodeURIComponent(screeningId) + '/assentos');
        const freed = (mapAfter.json?.seats ?? []).filter((item) => ['B1', 'B2'].includes(item.seat) && item.available).map((item) => item.seat);
        const expired = await call('/api/pedidos/' + expiring.json.id);
        check(
          'Pré-reserva expirada libera assentos',
          freed.length === 2 && expired.json?.status === 'expired',
          'pedido=' + expired.json?.status + ', assentos liberados=' + freed.join(','),
        );

        const repeatedExpired = await call('/api/pedidos', {
          method: 'POST',
          headers: { Origin: BASE, 'Content-Type': 'application/json', 'Idempotency-Key': expiryKey },
          body: expiryBody,
        });
        check(
          'Repetição de pré-reserva expirada retorna 410',
          repeatedExpired.status === 410 && repeatedExpired.json?.error === 'RESERVATION_EXPIRED',
          'HTTP ' + repeatedExpired.status + ' ' + (repeatedExpired.json?.error ?? ''),
        );
      }
    } catch (error) {
      check('Pré-reserva expirada libera assentos', false, (error.stack ?? String(error)).split('\n').slice(0, 3).join(' | '));
    }
  }

  // Concorrência: duas pré-reservas simultâneas disputam o mesmo assento; o lock transacional
  // do servidor deixa exatamente uma vencer.
  const seatsWithOrders = await call('/api/admin/sessoes/' + encodeURIComponent(screeningId) + '/assentos', {
    method: 'PUT', headers: admin, body: JSON.stringify({ seats: ['A1'] }),
  });
  check('Mapa de sessão com pedidos não pode mudar', seatsWithOrders.status === 409 && seatsWithOrders.json?.error === 'SCREENING_HAS_ORDERS', 'HTTP ' + seatsWithOrders.status + ' ' + (seatsWithOrders.json?.error ?? ''));

  const deleteWithOrders = await call('/api/admin/sessoes/' + encodeURIComponent(screeningId), { method: 'DELETE', headers: admin });
  check('Sessão com pedidos não pode ser excluída', deleteWithOrders.status === 409 && deleteWithOrders.json?.error === 'SCREENING_HAS_ORDERS', 'HTTP ' + deleteWithOrders.status + ' ' + (deleteWithOrders.json?.error ?? ''));

  // Conteúdo da lista administrativa: comprador, itens, total e status por pedido.
  const adminOrders = await call('/api/admin/pedidos', { headers: admin });
  const ordersList = adminOrders.json?.orders ?? [];
  const criadoNaLista = ordersList.find((item) => item.id === orderId);
  check(
    'Lista administrativa de pedidos com campos completos',
    adminOrders.status === 200 &&
      ordersList.length > 0 &&
      ordersList.every((order) =>
        typeof order.id === 'string' &&
        typeof order.screeningId === 'string' &&
        typeof order.title === 'string' &&
        typeof order.buyer === 'object' && typeof order.buyer.name === 'string' && typeof order.buyer.phone === 'string' &&
        Array.isArray(order.items) && order.items.length > 0 &&
        order.items.every((item) => typeof item.seat === 'string' && (item.type === 'full' || item.type === 'half') && typeof item.priceCents === 'number') &&
        typeof order.totalCents === 'number' &&
        (order.status === 'held' || order.status === 'paid'),
      ) &&
      criadoNaLista?.status === 'held' && criadoNaLista?.totalCents === 6000 && criadoNaLista?.items.length === 2,
    'pedidos=' + ordersList.length + ', criado=' + JSON.stringify({ status: criadoNaLista?.status, total: criadoNaLista?.totalCents, itens: criadoNaLista?.items?.length, comprador: criadoNaLista?.buyer?.name }),
  );

  const ordersPage1 = await call('/api/admin/pedidos?limite=2&offset=0', { headers: admin });
  const ordersPage2 = await call('/api/admin/pedidos?limite=2&offset=2', { headers: admin });
  check(
    'Paginação da lista administrativa de pedidos',
    ordersPage1.status === 200 && (ordersPage1.json?.orders ?? []).length === 2 && (ordersPage1.json?.total ?? 0) > 2 &&
      (ordersPage2.json?.orders ?? [])[0]?.id !== (ordersPage1.json?.orders ?? [])[0]?.id &&
      ordersPage2.json?.total === ordersPage1.json?.total,
    'total=' + (ordersPage1.json?.total ?? '-') + ', pág1=' + (ordersPage1.json?.orders ?? []).length +
      ', pág2=' + (ordersPage2.json?.orders ?? []).length,
  );

  const heldOrders = await call('/api/admin/pedidos?status=held&limite=5', { headers: admin });
  const heldRows = heldOrders.json?.orders ?? [];
  check(
    'Filtro de status dos pedidos no servidor',
    heldOrders.status === 200 && heldRows.length > 0 && heldRows.every((item) => item.status === 'held') &&
      (heldOrders.json?.total ?? 0) <= (adminOrders.json?.total ?? Infinity),
    'HTTP ' + heldOrders.status + ', aguardando=' + heldRows.length + '/' + (heldOrders.json?.total ?? '-'),
  );

  check(
    'Contagens por status nos chips da bilheteria',
    heldOrders.status === 200 &&
      (heldOrders.json?.counts?.held ?? 0) === heldOrders.json?.total &&
      (heldOrders.json?.counts?.all ?? 0) === (heldOrders.json?.counts?.held ?? 0) + (heldOrders.json?.counts?.paid ?? 0) &&
      (heldOrders.json?.counts?.paid ?? 0) > 0,
    'aguardando=' + (heldOrders.json?.counts?.held ?? '-') + ', pagos=' + (heldOrders.json?.counts?.paid ?? '-'),
  );

  const searchOrders = await call('/api/admin/pedidos?q=' + orderId, { headers: admin });
  check(
    'Busca de pedidos no servidor',
    searchOrders.status === 200 && (searchOrders.json?.orders ?? []).length === 1 &&
      (searchOrders.json?.orders ?? [])[0]?.id === orderId,
    'HTTP ' + searchOrders.status + ', encontrados=' + (searchOrders.json?.orders ?? []).length,
  );

  const byScreening = await call('/api/admin/pedidos?screeningId=' + encodeURIComponent(screeningId) + '&limite=10', { headers: admin });
  const screeningRows = byScreening.json?.orders ?? [];
  check(
    'Filtro por sessão dos pedidos no servidor',
    byScreening.status === 200 && screeningRows.length > 0 && screeningRows.every((item) => item.screeningId === screeningId) &&
      (byScreening.json?.screenings ?? []).some((item) => item.id === screeningId),
    'HTTP ' + byScreening.status + ', pedidos=' + screeningRows.length + ', sessões=' + (byScreening.json?.screenings ?? []).length,
  );

  const byValue = await call('/api/admin/pedidos?sort=value-asc&limite=5', { headers: admin });
  const valueRows = byValue.json?.orders ?? [];
  check(
    'Ordenação de pedidos por valor no servidor',
    byValue.status === 200 && valueRows.length === 5 &&
      valueRows.every((item, index) => index === 0 || valueRows[index - 1].totalCents <= item.totalCents),
    'valores=' + valueRows.map((item) => item.totalCents).join(','),
  );

  const bySession = await call('/api/admin/pedidos?sort=oldest&limite=5', { headers: admin });
  const sessionOrderRows = bySession.json?.orders ?? [];
  check(
    'Ordenação de pedidos por sessão no servidor',
    bySession.status === 200 && sessionOrderRows.length === 5 &&
      sessionOrderRows.every((item, index) => index === 0 || sessionOrderRows[index - 1].startsAt <= item.startsAt),
    'inícios=' + sessionOrderRows.map((item) => item.startsAt.slice(0, 10)).join(','),
  );

  const emptyOrderPeriod = await call('/api/admin/pedidos?from=2020-01-01&to=2020-01-02', { headers: admin });
  check(
    'Período sem pedidos devolve lista vazia',
    emptyOrderPeriod.status === 200 && (emptyOrderPeriod.json?.orders ?? []).length === 0 && emptyOrderPeriod.json?.total === 0,
    'HTTP ' + emptyOrderPeriod.status + ', total=' + (emptyOrderPeriod.json?.total ?? '-'),
  );

  const orderPeriod = await call('/api/admin/pedidos?from=2026-12-01&to=2027-12-31&limite=10', { headers: admin });
  const spDay = (iso) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date(iso));
  const periodRows = orderPeriod.json?.orders ?? [];
  check(
    'Período dos pedidos filtra pela data da sessão',
    orderPeriod.status === 200 && periodRows.length > 0 &&
      periodRows.every((item) => spDay(item.startsAt) >= '2026-12-01' && spDay(item.startsAt) <= '2027-12-31'),
    'HTTP ' + orderPeriod.status + ', pedidos=' + periodRows.length + ', total=' + (orderPeriod.json?.total ?? '-'),
  );

  const invalidOrderPeriod = await call('/api/admin/pedidos?from=2026-13-99', { headers: admin });
  check('Data inválida no período de pedidos é recusada', invalidOrderPeriod.status === 400, 'HTTP ' + invalidOrderPeriod.status);

  const raceBody = (seat) => JSON.stringify({
    screeningId,
    seats: [{ seat, type: 'full', halfConfirmed: false }],
    buyer: { name: 'Teste E2E', phone: '14999999999' },
    dataNoticeAccepted: true,
  });
  const [raceA, raceB] = await Promise.all([
    call('/api/pedidos', {
      method: 'POST',
      headers: { Origin: BASE, 'Content-Type': 'application/json', 'Idempotency-Key': randomUUID() },
      body: raceBody('C1'),
    }),
    call('/api/pedidos', {
      method: 'POST',
      headers: { Origin: BASE, 'Content-Type': 'application/json', 'Idempotency-Key': randomUUID() },
      body: raceBody('C1'),
    }),
  ]);
  const raceStatuses = [raceA.status, raceB.status].sort((a, b) => a - b);
  const wins = [raceA, raceB].filter((item) => item.status < 300).length;
  const losses = [raceA, raceB].filter((item) => item.status === 409).length;
  check(
    'Concorrência: apenas uma reserva vence o assento',
    wins === 1 && losses === 1,
    'status=' + raceStatuses.join(',') + ' (uma 2xx, uma 409)',
  );

  const wrongProof = await call('/api/admin/pedidos/' + orderId, {
    method: 'PATCH', headers: admin,
    body: JSON.stringify({ action: 'mark-paid', verifiedHalfSeats: ['A3'] }),
  });
  check('Meia-entrada de assento estranho ao pedido é recusada', wrongProof.status === 409, 'HTTP ' + wrongProof.status + ' ' + (wrongProof.json?.error ?? ''));

  const badProofList = await call('/api/admin/pedidos/' + orderId, {
    method: 'PATCH', headers: admin,
    body: JSON.stringify({ action: 'mark-paid', verifiedHalfSeats: 'A2' }),
  });
  check('Lista de comprovações não-array é recusada', badProofList.status === 400, 'HTTP ' + badProofList.status + ' ' + (badProofList.json?.error ?? ''));

  const malformedOrder = await call('/api/admin/pedidos/id-invalido', {
    method: 'PATCH', headers: admin, body: JSON.stringify({ action: 'cancel' }),
  });
  check('Pedido com id malformado retorna 404', malformedOrder.status === 404, 'HTTP ' + malformedOrder.status);

  const badAction = await call('/api/admin/pedidos/' + orderId, {
    method: 'PATCH', headers: admin, body: JSON.stringify({ action: 'apagar' }),
  });
  check('Ação administrativa inválida é recusada', badAction.status === 400, 'HTTP ' + badAction.status);

  const checkinHeld = await call('/api/admin/pedidos/' + orderId, {
    method: 'PATCH', headers: admin, body: JSON.stringify({ action: 'check-in' }),
  });
  check('Check-in sem pagamento é recusado', checkinHeld.status === 409 && checkinHeld.json?.error === 'ORDER_NOT_PAID', 'HTTP ' + checkinHeld.status + ' ' + (checkinHeld.json?.error ?? ''));

  const unpaidProof = await call('/api/admin/pedidos/' + orderId, {
    method: 'PATCH', headers: admin,
    body: JSON.stringify({ action: 'mark-paid', verifiedHalfSeats: [] }),
  });
  check('Meia-entrada sem conferência é recusada', unpaidProof.status >= 400, 'HTTP ' + unpaidProof.status + ' ' + (unpaidProof.json?.error ?? ''));

  // Cancelamento: a pré-reserva vencedora da corrida é cancelada pelo admin e o assento volta ao mapa.
  const raceWinner = [raceA, raceB].find((item) => item.status < 300);
  const raceOrderId = raceWinner?.json?.id ?? '';
  const cancelled = await call('/api/admin/pedidos/' + raceOrderId, {
    method: 'PATCH', headers: admin, body: JSON.stringify({ action: 'cancel' }),
  });
  const cancelledPublic = await call('/api/pedidos/' + raceOrderId);
  const mapAfterCancel = await call('/api/sessoes/' + encodeURIComponent(screeningId) + '/assentos');
  const c1Available = (mapAfterCancel.json?.seats ?? []).some((item) => item.seat === 'C1' && item.available);
  check(
    'Cancelamento libera assentos',
    cancelled.status === 200 && cancelledPublic.json?.status === 'cancelled' && c1Available,
    'PATCH ' + cancelled.status + ', pedido=' + cancelledPublic.json?.status + ', C1 livre=' + c1Available,
  );

  const cancelledAgain = await call('/api/admin/pedidos/' + raceOrderId, {
    method: 'PATCH', headers: admin, body: JSON.stringify({ action: 'cancel' }),
  });
  check('Cancelamento repetido é recusado', cancelledAgain.status === 409, 'HTTP ' + cancelledAgain.status + ' ' + (cancelledAgain.json?.error ?? ''));

  const summaryBeforePay = await call('/api/admin/resumo?periodo=all', { headers: admin });
  const paid = await call('/api/admin/pedidos/' + orderId, {
    method: 'PATCH', headers: admin,
    body: JSON.stringify({ action: 'mark-paid', verifiedHalfSeats: ['A2'] }),
  });
  check('Admin confirma pagamento', paid.status === 200 && paid.json?.status === 'paid', 'HTTP ' + paid.status + ' ' + paid.text);

  const csvPaid = await call('/api/admin/pedidos?format=csv&status=paid&screeningId=' + encodeURIComponent(screeningId), { headers: admin });
  const csvPaidOrders = csvPaid.text.replace(/^\uFEFF/, '').split('\r\n').slice(1);
  check(
    'CSV de pedidos filtra por status e sessão',
    csvPaid.status === 200 && csvPaidOrders.some((line) => line.startsWith(orderId)) &&
      csvPaidOrders.every((line) => line.split(';')[1] === 'paid'),
    'linhas=' + csvPaidOrders.length + ', inclui pedido=' + csvPaidOrders.some((line) => line.startsWith(orderId)),
  );

  const summaryAfterPay = await call('/api/admin/resumo?periodo=all', { headers: admin });
  check(
    'Resumo atualiza após confirmação de pagamento',
    summaryAfterPay.status === 200 &&
      (summaryAfterPay.json?.paidOrders ?? 0) === (summaryBeforePay.json?.paidOrders ?? -1) + 1 &&
      (summaryAfterPay.json?.revenueCents ?? 0) === (summaryBeforePay.json?.revenueCents ?? -1) + 6000,
    'pagos ' + (summaryBeforePay.json?.paidOrders ?? '-') + ' -> ' + (summaryAfterPay.json?.paidOrders ?? '-') +
      ', receita ' + (summaryBeforePay.json?.revenueCents ?? '-') + ' -> ' + (summaryAfterPay.json?.revenueCents ?? '-'),
  );

  const afterPay = await call('/api/pedidos/' + orderId);
  check('Pedido aparece como pago', afterPay.json?.status === 'paid' && !!afterPay.json?.paidAt, 'status=' + afterPay.json?.status + ', paidAt=' + afterPay.json?.paidAt);

  const checkin = await call('/api/admin/pedidos/' + orderId, {
    method: 'PATCH', headers: admin, body: JSON.stringify({ action: 'check-in' }),
  });
  check('Check-in na portaria', checkin.status === 200 && checkin.json?.status === 'checked-in' && !!checkin.json?.checkedInAt, 'HTTP ' + checkin.status + ', status=' + (checkin.json?.status ?? '-') + ', em=' + (checkin.json?.checkedInAt ?? '-'));

  const checkinAgain = await call('/api/admin/pedidos/' + orderId, {
    method: 'PATCH', headers: admin, body: JSON.stringify({ action: 'check-in' }),
  });
  check('Check-in repetido é recusado', checkinAgain.status === 409 && checkinAgain.json?.error === 'ALREADY_CHECKED_IN', 'HTTP ' + checkinAgain.status + ' ' + (checkinAgain.json?.error ?? ''));

  const dailyFinal = await call('/api/admin/relatorio?dia=' + encodeURIComponent(diaSP), { headers: admin });
  check(
    'Relatório reflete pagamento e retirada',
    (dailyFinal.json?.paidOrders ?? 0) >= 1 && (dailyFinal.json?.revenueCents ?? 0) >= 6000 && (dailyFinal.json?.checkedInTickets ?? 0) >= 1,
    JSON.stringify(dailyFinal.json),
  );

  const managedAfterCheckin = await call('/api/admin/pedidos', { headers: admin });
  const retirado = (managedAfterCheckin.json?.orders ?? []).find((item) => item.id === orderId);
  check('Check-in visível na lista admin', !!retirado?.checkedInAt, 'checkedInAt=' + (retirado?.checkedInAt ?? '-'));

  const csvAfter = await call('/api/admin/pedidos?format=csv', { headers: admin });
  const csvLinesAfter = csvAfter.text.replace(/^\uFEFF/, '').split('\r\n');
  const linhaPedido = csvLinesAfter.find((line) => line.startsWith(orderId)) ?? '';
  const retiradaCsv = linhaPedido.split(';').at(-1) ?? '';
  check('CSV inclui retirada_em', csvLinesAfter[0].endsWith('retirada_em') && retiradaCsv.length > 0, 'coluna=' + csvLinesAfter[0].split(';').at(-1) + ', valor=' + (retiradaCsv || '-'));

  const minhas = await call('/api/minhas-reservas', { headers: { Cookie: customerCookie } });
  check(
    'Reserva vinculada à conta',
    minhas.status === 200 && (minhas.json?.orders ?? []).some((item) => item.screeningId === screeningId),
    'HTTP ' + minhas.status + ', pedidos=' + (minhas.json?.orders ?? []).length,
  );
  const reservaConta = (minhas.json?.orders ?? []).find((item) => item.screeningId === screeningId);
  check('Status da reserva da conta', reservaConta?.status === 'expired', 'status=' + (reservaConta?.status ?? '-'));
  const semConta = await call('/api/minhas-reservas');
  check('Minhas reservas exige login', semConta.status === 401, 'HTTP ' + semConta.status);

  const managedFinal = await call('/api/admin/sessoes', { headers: admin });
  const sessaoFinal = (managedFinal.json?.screenings ?? []).find((item) => item.id === screeningId);
  check(
    'Relatório de ocupação da sessão',
    !!sessaoFinal && sessaoFinal.soldSeats >= 2 && sessaoFinal.revenueCents >= 6000 &&
      typeof sessaoFinal.heldSeats === 'number' && typeof sessaoFinal.availableSeats === 'number',
    'vendidos=' + sessaoFinal?.soldSeats + ', reservados=' + sessaoFinal?.heldSeats + ', livres=' + sessaoFinal?.availableSeats + ', receita=' + sessaoFinal?.revenueCents,
  );

  const cancelPaid = await call('/api/admin/pedidos/' + orderId, {
    method: 'PATCH', headers: admin, body: JSON.stringify({ action: 'cancel' }),
  });
  const stillPaid = await call('/api/pedidos/' + orderId);
  check('Pedido pago não é cancelável', cancelPaid.status >= 400 && stillPaid.json?.status === 'paid', 'HTTP ' + cancelPaid.status + ', status final=' + stillPaid.json?.status);

  const closed = await call('/api/admin/sessoes/' + encodeURIComponent(screeningId), {
    method: 'PATCH', headers: admin, body: JSON.stringify({ salesEnabled: false }),
  });
  const mapClosed = await call('/api/sessoes/' + encodeURIComponent(screeningId) + '/assentos');
  check('Sessão fechada não expõe assentos', closed.status === 200 && mapClosed.status === 404, 'PATCH ' + closed.status + ', GET assentos ' + mapClosed.status);

  const missingOrder = await call('/api/pedidos/' + randomUUID());
  check('Pedido inexistente retorna 404', missingOrder.status === 404, 'HTTP ' + missingOrder.status + ' ' + (missingOrder.json?.error ?? ''));

  const missingSeats = await call('/api/sessoes/01-01-2031-20h00/assentos');
  check('Mapa de sessão inexistente retorna 404', missingSeats.status === 404, 'HTTP ' + missingSeats.status + ' ' + (missingSeats.json?.error ?? ''));

  if (withDb) {
    // Resumo do painel: agregados do servidor, conferidos contra o banco logo abaixo.
    const summaryAll = await call('/api/admin/resumo?periodo=all', { headers: admin });
    const summaryToday = await call('/api/admin/resumo?periodo=today', { headers: admin });
    const summaryWeek = await call('/api/admin/resumo?periodo=week', { headers: admin });
    const summaryInvalid = await call('/api/admin/resumo?periodo=xyz', { headers: admin });
    const summaryNoAuth = await call('/api/admin/resumo');

    // 5 tentativas por janela: a sexta é bloqueada (roda por último, pois enche a janela).
    await sleep(11_000); // espera o pool do servidor liberar o socket único antes de conectar
    const dbTotals = await withDb(async (db) => {
      await db.query('DELETE FROM cinema_admin_login_rate_limits');
      await db.query('DELETE FROM cinema_reservation_rate_limits');
      const paid = await db.query("SELECT COUNT(*)::int AS n, COALESCE(SUM(total_cents),0)::int AS revenue FROM cinema_orders WHERE status = 'paid'");
      const held = await db.query("SELECT COUNT(*)::int AS n FROM cinema_orders WHERE status = 'held' AND expires_at > NOW()");
      const open = await db.query('SELECT COUNT(*)::int AS n FROM cinema_screenings WHERE sales_enabled AND starts_at > NOW()');
      return { ...paid.rows[0], held: held.rows[0].n, open: open.rows[0].n };
    });
    check(
      'Resumo do painel vem do servidor',
      summaryAll.status === 200 && summaryAll.json?.paidOrders === dbTotals.n &&
        summaryAll.json?.revenueCents === dbTotals.revenue &&
        summaryAll.json?.sessionsOpen === dbTotals.open &&
        // Holds podem expirar entre as duas leituras: a da API (antes) nunca mostra menos.
        (summaryAll.json?.waitingOrders ?? -1) >= dbTotals.held,
      JSON.stringify({ api: summaryAll.json, banco: dbTotals }),
    );
    check(
      'Resumo do dia é um recorte do total',
      summaryToday.status === 200 && (summaryToday.json?.paidOrders ?? 0) <= (summaryAll.json?.paidOrders ?? 0) &&
        (summaryToday.json?.revenueCents ?? 0) <= (summaryAll.json?.revenueCents ?? 0),
      JSON.stringify(summaryToday.json),
    );
    check(
      'Período inválido no resumo vira total',
      summaryInvalid.status === 200 && summaryInvalid.json?.paidOrders === summaryAll.json?.paidOrders,
      'inválido=' + (summaryInvalid.json?.paidOrders ?? '-') + ', total=' + (summaryAll.json?.paidOrders ?? '-'),
    );
    check(
      'Resumo da semana fica entre o dia e o total',
      summaryWeek.status === 200 && summaryWeek.json?.period === 'week' &&
        (summaryWeek.json?.paidOrders ?? 0) >= (summaryToday.json?.paidOrders ?? 0) &&
        (summaryWeek.json?.paidOrders ?? 0) <= (summaryAll.json?.paidOrders ?? 0) &&
        (summaryWeek.json?.revenueCents ?? 0) >= (summaryToday.json?.revenueCents ?? 0) &&
        (summaryWeek.json?.revenueCents ?? 0) <= (summaryAll.json?.revenueCents ?? 0),
      JSON.stringify(summaryWeek.json),
    );
    check('Resumo exige admin', summaryNoAuth.status === 401, 'HTTP ' + summaryNoAuth.status);
    const attempts = [];
    for (let i = 0; i < 6; i += 1) {
      attempts.push(await call('/api/admin/auth', {
        method: 'POST',
        headers: { Origin: BASE, 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: 'x'.repeat(40) }),
      }));
    }
    const statuses = attempts.map((item) => item.status);
    check(
      'Rate limit de login admin',
      statuses.slice(0, 5).every((status) => status === 401) && statuses[5] === 429,
      'status=' + statuses.join(','),
    );

    // Cadastro: 5 tentativas por janela; a sexta é bloqueada (corpos inválidos não criam contas).
    const signupAttempts = [];
    for (let i = 0; i < 6; i += 1) {
      signupAttempts.push(await call('/api/auth/cadastro', {
        method: 'POST',
        headers: { Origin: BASE, 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'x', email: 'nao-e-email', password: '123' }),
      }));
    }
    const signupStatuses = signupAttempts.map((item) => item.status);
    check(
      'Rate limit de cadastro',
      signupStatuses.slice(0, 5).every((status) => status === 400) && signupStatuses[5] === 429,
      'status=' + signupStatuses.join(','),
    );

    // Troca de senha: 5 tentativas por janela; a sexta é bloqueada mesmo com sessão válida.
    const passwordAttempts = [];
    for (let i = 0; i < 6; i += 1) {
      passwordAttempts.push(await call('/api/auth/senha', {
        method: 'POST',
        headers: { Origin: BASE, 'Content-Type': 'application/json', Cookie: customerCookie },
        body: JSON.stringify({ currentPassword: 'senha-errada-123', newPassword: 'outra-senha-456' }),
      }));
    }
    const passwordStatuses = passwordAttempts.map((item) => item.status);
    const passwordErrors = passwordAttempts.map((item) => item.json?.error);
    check(
      'Rate limit de troca de senha',
      passwordStatuses.slice(0, 5).every((status) => status === 401) && passwordStatuses[5] === 429 &&
        passwordErrors.slice(0, 5).every((code) => code === 'INVALID_CREDENTIALS') && passwordErrors[5] === 'RATE_LIMITED',
      'status=' + passwordStatuses.join(',') + ', erros=' + passwordErrors.join(','),
    );

    // O cliente logado cancela a própria pré-reserva; outra conta não pode cancelá-la.
    const reopened = await call('/api/admin/sessoes/' + encodeURIComponent(screeningId), {
      method: 'PATCH', headers: admin, body: JSON.stringify({ salesEnabled: true }),
    });
    check('Reabrir vendas para o cancelamento do cliente', reopened.status === 200 && reopened.json?.salesEnabled === true, 'HTTP ' + reopened.status);

    const own = await call('/api/pedidos', {
      method: 'POST',
      headers: { Origin: BASE, 'Content-Type': 'application/json', 'Idempotency-Key': randomUUID(), Cookie: customerCookie },
      body: JSON.stringify({
        screeningId,
        seats: [{ seat: 'B1', type: 'full', halfConfirmed: false }],
        buyer: { name: 'Cliente Teste', phone: '14999999999' },
        dataNoticeAccepted: true,
      }),
    });
    check('Pré-reserva do cliente criada', own.status === 201 && own.json?.status === 'held', 'HTTP ' + own.status + ' ' + (own.json?.error ?? ''));

    if (own.status === 201) {
      const otherCancel = await call('/api/minhas-reservas/' + own.json.id, {
        method: 'DELETE', headers: { Origin: BASE, Cookie: adminAccountCookie },
      });
      check('Outra conta não cancela a reserva', otherCancel.status === 404, 'HTTP ' + otherCancel.status + ' ' + (otherCancel.json?.error ?? ''));

      const noLoginCancel = await call('/api/minhas-reservas/' + own.json.id, { method: 'DELETE', headers: { Origin: BASE } });
      check('Cancelamento pelo cliente exige login', noLoginCancel.status === 401, 'HTTP ' + noLoginCancel.status);

      const ownCancel = await call('/api/minhas-reservas/' + own.json.id, {
        method: 'DELETE', headers: { Origin: BASE, Cookie: customerCookie },
      });
      const afterOwnCancel = await call('/api/pedidos/' + own.json.id);
      const mapAfterOwnCancel = await call('/api/sessoes/' + encodeURIComponent(screeningId) + '/assentos');
      const b1Free = (mapAfterOwnCancel.json?.seats ?? []).some((item) => item.seat === 'B1' && item.available);
      check(
        'Cliente cancela a própria pré-reserva e libera o assento',
        ownCancel.status === 200 && afterOwnCancel.json?.status === 'cancelled' && b1Free,
        'HTTP ' + ownCancel.status + ', pedido=' + afterOwnCancel.json?.status + ', B1 livre=' + b1Free,
      );

      const ownCancelAgain = await call('/api/minhas-reservas/' + own.json.id, {
        method: 'DELETE', headers: { Origin: BASE, Cookie: customerCookie },
      });
      check('Cancelamento repetido pelo cliente é recusado', ownCancelAgain.status === 409, 'HTTP ' + ownCancelAgain.status + ' ' + (ownCancelAgain.json?.error ?? ''));
    }

    // Logout forçado: a equipe encerra as sessões da conta e o cliente entra de novo.
    const revokeNoAuth = await call('/api/admin/contas/' + customerId + '/sessoes', { method: 'DELETE' });
    check('Encerrar sessões exige admin', revokeNoAuth.status === 401, 'HTTP ' + revokeNoAuth.status);

    const revoked = await call('/api/admin/contas/' + customerId + '/sessoes', { method: 'DELETE', headers: admin });
    check(
      'Encerrar sessões da conta (admin)',
      revoked.status === 200 && revoked.json?.sessionsRevoked >= 1,
      'HTTP ' + revoked.status + ', encerradas=' + (revoked.json?.sessionsRevoked ?? '-'),
    );
    const oldSession = await call('/api/auth/me', { headers: { Cookie: customerCookie } });
    check('Sessões antigas invalidadas', oldSession.json?.user === null, 'me=' + JSON.stringify(oldSession.json?.user));

    const sessionsAfterRevoke = await call('/api/admin/contas?q=' + encodeURIComponent(customerEmail), { headers: admin });
    const accountAfterRevoke = (sessionsAfterRevoke.json?.accounts ?? [])[0];
    check(
      'Contagem de sessões zera após encerramento',
      sessionsAfterRevoke.status === 200 && accountAfterRevoke?.activeSessions === 0,
      'sessões=' + (accountAfterRevoke?.activeSessions ?? '-'),
    );

    const revokeAudit = await call('/api/admin/auditoria', { headers: admin });
    const revokeEntry = (revokeAudit.json?.entries ?? []).find(
      (item) => item.action === 'sessions-revoked' && item.targetEmail === customerEmail,
    );
    check('Encerramento registrado na auditoria', !!revokeEntry, 'alvo=' + (revokeEntry?.targetEmail ?? '-'));

    const relogin = await call('/api/auth/login', {
      method: 'POST', headers: { Origin: BASE, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: customerEmail, password: customerPassword }),
    });
    customerCookie = (relogin.headers.get('set-cookie') ?? '').match(/meqe_user=[^;]+/)?.[0] ?? customerCookie;
    check('Cliente entra de novo após encerramento', relogin.status === 200 && customerCookie !== '', 'HTTP ' + relogin.status);

    // A lista de reservas da conta é paginada e informa o total.
    const accountPage1 = await call('/api/minhas-reservas?limite=1&offset=0', { headers: { Cookie: customerCookie } });
    const accountPage2 = await call('/api/minhas-reservas?limite=1&offset=1', { headers: { Cookie: customerCookie } });
    check(
      'Paginação das reservas da conta',
      accountPage1.status === 200 && (accountPage1.json?.orders ?? []).length === 1 && (accountPage1.json?.total ?? 0) >= 2 &&
        (accountPage2.json?.orders ?? [])[0]?.id !== (accountPage1.json?.orders ?? [])[0]?.id &&
        accountPage2.json?.total === accountPage1.json?.total,
      'total=' + (accountPage1.json?.total ?? '-') + ', pág1=' + (accountPage1.json?.orders ?? []).length +
        ', pág2=' + (accountPage2.json?.orders ?? []).length,
    );

    const byStatus = await call('/api/admin/pedidos?sort=status&limite=5', { headers: admin });
    check(
      'Ordenação por status põe as pré-reservas primeiro',
      byStatus.status === 200 && (byStatus.json?.orders ?? [])[0]?.status === 'held',
      'primeiro=' + ((byStatus.json?.orders ?? [])[0]?.status ?? '-'),
    );

    const cancelledOnly = await call('/api/minhas-reservas?status=cancelled', { headers: { Cookie: customerCookie } });
    const cancelledRows = cancelledOnly.json?.orders ?? [];
    check(
      'Filtro de status das reservas no servidor',
      cancelledOnly.status === 200 && cancelledRows.length >= 1 &&
        cancelledRows.every((item) => item.status === 'cancelled') &&
        (cancelledOnly.json?.counts?.cancelled ?? 0) === cancelledRows.length &&
        cancelledOnly.json?.counts?.all === accountPage1.json?.total,
      'HTTP ' + cancelledOnly.status + ', canceladas=' + cancelledRows.length +
        ', contagem=' + (cancelledOnly.json?.counts?.cancelled ?? '-') + ', total=' + (cancelledOnly.json?.counts?.all ?? '-'),
    );

    // Sessões da própria conta: listagem com a sessão atual e encerramento das demais.
    const sessionsNoLogin = await call('/api/auth/sessoes');
    check('Sessões da conta exigem login', sessionsNoLogin.status === 401, 'HTTP ' + sessionsNoLogin.status);

    const sessionsList = await call('/api/auth/sessoes', { headers: { Cookie: customerCookie } });
    const listedSessions = sessionsList.json?.sessions ?? [];
    check(
      'Sessões ativas da conta listadas',
      sessionsList.status === 200 && listedSessions.length >= 1 &&
        listedSessions.filter((item) => item.current).length === 1 &&
        listedSessions.every((item) => typeof item.createdAt === 'string' && typeof item.expiresAt === 'string'),
      'HTTP ' + sessionsList.status + ', sessões=' + listedSessions.length +
        ', atual=' + listedSessions.filter((item) => item.current).length,
    );

    const extraLogin = await call('/api/auth/login', {
      method: 'POST', headers: { Origin: BASE, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: customerEmail, password: customerPassword }),
    });
    const extraCookie = (extraLogin.headers.get('set-cookie') ?? '').match(/meqe_user=[^;]+/)?.[0] ?? '';
    const revokeOthers = await call('/api/auth/sessoes', { method: 'DELETE', headers: { Origin: BASE, Cookie: extraCookie } });
    const oldCookieMe = await call('/api/auth/me', { headers: { Cookie: customerCookie } });
    const newCookieMe = await call('/api/auth/me', { headers: { Cookie: extraCookie } });
    check(
      'Encerrar as outras sessões da conta',
      extraLogin.status === 200 && revokeOthers.status === 200 && (revokeOthers.json?.sessionsRevoked ?? 0) >= 1 &&
        oldCookieMe.json?.user === null && newCookieMe.json?.user?.email === customerEmail,
      'HTTP ' + revokeOthers.status + ', encerradas=' + (revokeOthers.json?.sessionsRevoked ?? '-') +
        ', antiga=' + JSON.stringify(oldCookieMe.json?.user) + ', nova=' + (newCookieMe.json?.user?.email ?? '-'),
    );
    customerCookie = extraCookie;

    // Encerrar uma sessão específica pelo id opaco, nunca a atual.
    const extraLogin2 = await call('/api/auth/login', {
      method: 'POST', headers: { Origin: BASE, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: customerEmail, password: customerPassword }),
    });
    const extraCookie2 = (extraLogin2.headers.get('set-cookie') ?? '').match(/meqe_user=[^;]+/)?.[0] ?? '';
    const sessionsTwo = await call('/api/auth/sessoes', { headers: { Cookie: extraCookie2 } });
    const listTwo = sessionsTwo.json?.sessions ?? [];
    const currentEntry = listTwo.find((item) => item.current);
    const otherEntry = listTwo.find((item) => !item.current);
    check(
      'Sessões listadas com id opaco',
      sessionsTwo.status === 200 && listTwo.length >= 2 && !!currentEntry && !!otherEntry &&
        listTwo.every((item) => typeof item.id === 'string' && item.id.length >= 8 && !('nonce' in item)),
      'sessões=' + listTwo.length + ', ids distintos=' + (currentEntry?.id !== otherEntry?.id),
    );

    const revokeCurrent = await call('/api/auth/sessoes/' + encodeURIComponent(currentEntry?.id ?? ''), {
      method: 'DELETE', headers: { Origin: BASE, Cookie: extraCookie2 },
    });
    check(
      'Sessão atual não pode ser encerrada',
      revokeCurrent.status === 409,
      'HTTP ' + revokeCurrent.status + ' ' + (revokeCurrent.json?.error ?? ''),
    );

    const revokeOther = await call('/api/auth/sessoes/' + encodeURIComponent(otherEntry?.id ?? ''), {
      method: 'DELETE', headers: { Origin: BASE, Cookie: extraCookie2 },
    });
    const otherSessionMe = await call('/api/auth/me', { headers: { Cookie: customerCookie } });
    check(
      'Encerrar uma sessão específica',
      revokeOther.status === 200 && revokeOther.json?.revoked === true && otherSessionMe.json?.user === null,
      'HTTP ' + revokeOther.status + ', outra sessão=' + JSON.stringify(otherSessionMe.json?.user),
    );
    customerCookie = extraCookie2;

    // Conta com pedidos não pode ser excluída pela equipe.
    const accountWithOrders = await call('/api/admin/contas/' + customerId, { method: 'DELETE', headers: admin });
    check(
      'Conta com pedidos não pode ser excluída',
      accountWithOrders.status === 409 && accountWithOrders.json?.error === 'ACCOUNT_HAS_ORDERS',
      'HTTP ' + accountWithOrders.status + ' ' + (accountWithOrders.json?.error ?? ''),
    );

    // LGPD: exportação e exclusão da própria conta (por último: encerra a sessão do cliente).
    const exported = await call('/api/auth/dados', { headers: { Cookie: customerCookie } });
    let exportedJson = null;
    try { exportedJson = JSON.parse(exported.text); } catch { exportedJson = null; }
    check(
      'Exportação dos dados da conta',
      exported.status === 200 && exportedJson?.user?.email === customerEmail &&
        Array.isArray(exportedJson?.orders) && exportedJson.orders.length > 0 &&
        (exported.headers.get('content-disposition') ?? '').includes('attachment'),
      'HTTP ' + exported.status + ', pedidos=' + (exportedJson?.orders?.length ?? 0),
    );
    const exportedSessions = exportedJson?.sessions ?? [];
    check(
      'Exportação inclui as sessões da conta',
      Array.isArray(exportedSessions) && exportedSessions.length >= 1 &&
        exportedSessions.filter((item) => item.current).length === 1 &&
        exportedSessions.every((item) =>
          typeof item.id === 'string' && typeof item.createdAt === 'string' && typeof item.expiresAt === 'string',
        ),
      'sessões=' + exportedSessions.length + ', atual=' + exportedSessions.filter((item) => item.current).length,
    );
    const exportNoLogin = await call('/api/auth/dados');
    check('Exportação exige login', exportNoLogin.status === 401, 'HTTP ' + exportNoLogin.status);

    const deleteWithoutPassword = await call('/api/auth/conta', {
      method: 'DELETE',
      headers: { Origin: BASE, 'Content-Type': 'application/json', Cookie: customerCookie },
      body: JSON.stringify({}),
    });
    check('Exclusão exige a senha', deleteWithoutPassword.status === 400, 'HTTP ' + deleteWithoutPassword.status);

    const deleteWrongPassword = await call('/api/auth/conta', {
      method: 'DELETE',
      headers: { Origin: BASE, 'Content-Type': 'application/json', Cookie: customerCookie },
      body: JSON.stringify({ password: 'senha-errada-123' }),
    });
    check('Exclusão recusa senha errada', deleteWrongPassword.status === 401, 'HTTP ' + deleteWrongPassword.status);

    const deletedAccount = await call('/api/auth/conta', {
      method: 'DELETE',
      headers: { Origin: BASE, 'Content-Type': 'application/json', Cookie: customerCookie },
      body: JSON.stringify({ password: customerPassword }),
    });
    check('Cliente exclui a própria conta', deletedAccount.status === 200 && deletedAccount.json?.deleted === true, 'HTTP ' + deletedAccount.status);

    const afterDelete = await call('/api/auth/me', { headers: { Cookie: customerCookie } });
    check('Sessão encerrada após exclusão da conta', afterDelete.json?.user === null, 'me=' + JSON.stringify(afterDelete.json?.user));

    // A confirmação de senha da exclusão também é limitada (como a troca de senha).
    // Tenta até o bloqueio: a janela de 15 min pode virar no meio da execução.
    const deletionStatuses = [];
    for (let i = 0; i < 8; i += 1) {
      const attempt = await call('/api/auth/conta', {
        method: 'DELETE',
        headers: { Origin: BASE, 'Content-Type': 'application/json', Cookie: customerCookie },
        body: JSON.stringify({ password: 'senha-errada-123' }),
      });
      deletionStatuses.push(attempt.status);
      if (attempt.status === 429) break;
    }
    check(
      'Exclusão de conta tem limite de tentativas',
      deletionStatuses[deletionStatuses.length - 1] === 429,
      'status=' + deletionStatuses.join(','),
    );

    await sleep(11_000);
    const deletionState = await withDb(async (db) => {
      const conta = await db.query('SELECT COUNT(*)::int AS n FROM cinema_users WHERE email = $1', [customerEmail]);
      const comEmail = await db.query('SELECT COUNT(*)::int AS n FROM cinema_orders WHERE buyer_email = $1', [customerEmail]);
      const anonimizados = await db.query("SELECT COUNT(*)::int AS n FROM cinema_orders WHERE buyer_name = 'Conta excluída' AND buyer_email IS NULL AND user_id IS NULL");
      return { conta: conta.rows[0].n, comEmail: comEmail.rows[0].n, anonimizados: anonimizados.rows[0].n };
    });
    check(
      'Exclusão remove a conta e anonimiza os pedidos',
      deletionState.conta === 0 && deletionState.comEmail === 0 && deletionState.anonimizados > 0,
      JSON.stringify(deletionState),
    );
  }
} catch (error) {
  check('Execução sem exceções', false, String(error));
} finally {
  if (screeningId) {
    try {
      const closed = await call('/api/admin/sessoes/' + encodeURIComponent(screeningId), {
        method: 'PATCH', headers: admin, body: JSON.stringify({ salesEnabled: false }),
      });
      check('Fechar vendas da sessão de teste', closed.status === 200, 'HTTP ' + closed.status);
    } catch { check('Fechar vendas da sessão de teste', false, 'exceção'); }
  }
}

const failed = results.filter((item) => !item.ok).length;
console.log('\nRESULTADO: ' + (results.length - failed) + '/' + results.length + ' verificações passaram' + (failed ? ' — ' + failed + ' FALHARAM' : ' — TUDO OK'));
process.exitCode = failed ? 1 : 0;
