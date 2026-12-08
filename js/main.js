'use strict';

/* ===== Configuração: edite só aqui ===== */
const WHATSAPP = '5511977670384';   // DDI+DDD+número, só dígitos
const TELEFONE = '5511977670384';   // DDI+DDD+número, só dígitos. Vazio = não aparece na página
const AVALIACAO_URL = 'https://g.page/r/Cc-MUnz27e9WECE/review';
const MENSAGEM_WHATS = 'Olá! Vi o site do Halos Park e queria uma informação.';
const MAPA_URL = 'https://www.google.com/maps?q=Rua+Dr.+Zuquim,+449,+Santana,+S%C3%A3o+Paulo,+SP&output=embed';

const PRECO_PRIMEIRA_HORA = 14;
const PRECO_HORA_ADICIONAL = 4;
const HORAS_MIN = 1;
const HORAS_MAX = 12;

const FUSO = 'America/Sao_Paulo';
// Horários por dia da semana (0 = domingo ... 6 = sábado). null = fechado.
// Para abrir aos sábados no futuro: 6: { abre: '07:30', fecha: '13:00' }
const HORARIOS = {
  0: null,
  1: { abre: '07:30', fecha: '19:00' },
  2: { abre: '07:30', fecha: '19:00' },
  3: { abre: '07:30', fecha: '19:00' },
  4: { abre: '07:30', fecha: '19:00' },
  5: { abre: '07:30', fecha: '19:00' },
  6: null,
};
const AVISO_FECHANDO_MIN = 30;

// Feriados em que o estacionamento fica fechado, 'AAAA-MM-DD'.
// atualizar todo ano
// Nacionais + estadual de SP (9/7) + municipal de São Paulo (25/1, aniversário da cidade).
// Móveis: Sexta-feira Santa = Páscoa - 2 dias; Corpus Christi = Páscoa + 60 dias (Páscoa: 2026-04-05, 2027-03-28).
// Carnaval é ponto facultativo e não está na lista.
const FERIADOS = [
  // 2026
  '2026-01-01', '2026-01-25', '2026-04-03', '2026-04-21', '2026-05-01', '2026-06-04',
  '2026-07-09', '2026-09-07', '2026-10-12', '2026-11-02', '2026-11-15', '2026-11-20', '2026-12-25',
  // 2027
  '2027-01-01', '2027-01-25', '2027-03-26', '2027-04-21', '2027-05-01', '2027-05-27',
  '2027-07-09', '2027-09-07', '2027-10-12', '2027-11-02', '2027-11-15', '2027-11-20', '2027-12-25',
];
const NOMES_DIA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

/* ===== Links de contato ===== */
const $$ = (seletor) => document.querySelectorAll(seletor);

// '5511977670384' -> '(11) 97767-0384'
function formatarTelefone(digitos) {
  const nacional = digitos.replace(/^55/, '');
  const numero = nacional.slice(2);
  return `(${nacional.slice(0, 2)}) ${numero.slice(0, -4)}-${numero.slice(-4)}`;
}

function preencherLinks() {
  const whats = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(MENSAGEM_WHATS)}`;
  $$('[data-whats]').forEach((a) => { a.href = whats; });
  $$('[data-avaliacao]').forEach((a) => { a.href = AVALIACAO_URL; });
  if (TELEFONE) {
    $$('[data-tel]').forEach((a) => {
      a.href = `tel:+${TELEFONE}`;
      a.textContent = formatarTelefone(TELEFONE);
    });
    $$('[data-tel-item]').forEach((li) => { li.hidden = false; });
  }
}

/* ===== Selo "Aberto agora" ===== */
function minutos(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

function rotuloHora(min) {
  return `${Math.floor(min / 60)}:${String(min % 60).padStart(2, '0')}h`;
}

function agoraEmSaoPaulo(instante) {
  const partes = new Intl.DateTimeFormat('en-US', {
    timeZone: FUSO, year: 'numeric', month: 'numeric', day: 'numeric',
    weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23',
  }).formatToParts(instante);
  const valor = (tipo) => partes.find((p) => p.type === tipo).value;
  return {
    dia: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(valor('weekday')),
    min: (Number(valor('hour')) % 24) * 60 + Number(valor('minute')),
    ano: Number(valor('year')),
    mes: Number(valor('month')),
    diaMes: Number(valor('day')),
  };
}

// Data 'AAAA-MM-DD' de hoje + d dias, no calendário de São Paulo.
function dataISO(agora, d) {
  return new Date(Date.UTC(agora.ano, agora.mes - 1, agora.diaMes + d)).toISOString().slice(0, 10);
}

// Texto da próxima abertura ("abre seg às 7:30h"), pulando dias fechados e feriados.
function proximaAbertura(agora) {
  for (let d = 0; d <= 14; d++) {
    const dia = (agora.dia + d) % 7;
    const h = HORARIOS[dia];
    if (!h || FERIADOS.includes(dataISO(agora, d))) continue;
    if (d > 0 || agora.min < minutos(h.abre)) {
      const quando = d === 0 ? 'hoje' : d === 1 ? 'amanhã' : NOMES_DIA[dia];
      return `abre ${quando} às ${rotuloHora(minutos(h.abre))}`;
    }
  }
  return null;
}

function estadoAtual(instante = new Date()) {
  const agora = agoraEmSaoPaulo(instante);
  const feriado = FERIADOS.includes(dataISO(agora, 0));
  const hoje = HORARIOS[agora.dia];

  if (!feriado && hoje) {
    const fecha = minutos(hoje.fecha);
    if (agora.min >= minutos(hoje.abre) && agora.min < fecha) {
      return fecha - agora.min < AVISO_FECHANDO_MIN
        ? { aberto: true, texto: `Fecha às ${rotuloHora(fecha)}` }
        : { aberto: true, texto: 'Aberto agora' };
    }
  }

  const proxima = proximaAbertura(agora);
  const base = feriado ? 'Fechado · feriado' : 'Fechado';
  return { aberto: false, texto: proxima ? `${base} · ${proxima}` : base };
}

function atualizarSelo() {
  const { aberto, texto } = estadoAtual();
  $$('[data-status]').forEach((el) => {
    el.textContent = texto;
    el.classList.toggle('aberto', aberto);
  });
}

/* ===== Calculadora ===== */
function calcularValor(horas) {
  // CONFIRMAR: regra de fração e tolerância
  return PRECO_PRIMEIRA_HORA + PRECO_HORA_ADICIONAL * (horas - 1);
}

function iniciarCalculadora() {
  const menos = document.getElementById('menos');
  const mais = document.getElementById('mais');
  const saidaHoras = document.getElementById('horas');
  const saidaTotal = document.getElementById('total');
  if (!menos) return;
  let horas = HORAS_MIN;
  const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

  function desenhar() {
    saidaHoras.textContent = `${horas} ${horas === 1 ? 'hora' : 'horas'}`;
    saidaTotal.textContent = moeda.format(calcularValor(horas)).replace(/ /g, ' ');
    menos.disabled = horas <= HORAS_MIN;
    mais.disabled = horas >= HORAS_MAX;
  }
  menos.addEventListener('click', () => { horas = Math.max(HORAS_MIN, horas - 1); desenhar(); });
  mais.addEventListener('click', () => { horas = Math.min(HORAS_MAX, horas + 1); desenhar(); });
  desenhar();
}

/* ===== Mapa sob demanda ===== */
function iniciarMapa() {
  const botao = document.getElementById('ver-mapa');
  if (!botao) return;
  botao.addEventListener('click', () => {
    const quadro = document.createElement('iframe');
    quadro.src = MAPA_URL;
    quadro.title = 'Mapa: Halos Park Estacionamento, Rua Dr. Zuquim, 449, Santana, São Paulo';
    quadro.loading = 'lazy';
    quadro.referrerPolicy = 'no-referrer-when-downgrade';
    quadro.allowFullscreen = true;
    document.getElementById('mapa').replaceChildren(quadro);
  });
}

/* ===== Animações ao rolar ===== */
function iniciarRevelar() {
  const alvos = $$('.revelar, .ticket-wrap');
  if (!('IntersectionObserver' in window)) {
    alvos.forEach((el) => el.classList.add('visivel'));
    return;
  }
  const obs = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('visivel'); obs.unobserve(e.target); }
    });
  }, { threshold: 0.15 });
  alvos.forEach((el) => obs.observe(el));

  const pista = document.querySelector('.pista');
  if (pista) {
    const obsPista = new IntersectionObserver((entradas) => {
      if (entradas[0].isIntersecting) { pista.classList.add('na-tela'); obsPista.disconnect(); }
    }, { threshold: 0.5 });
    obsPista.observe(pista);
  }
}

/* ===== Botão flutuante do WhatsApp ===== */
function iniciarFab() {
  const fab = document.querySelector('.fab');
  if (!fab) return;
  const alternar = () => fab.classList.toggle('visivel', window.scrollY > 300);
  window.addEventListener('scroll', alternar, { passive: true });
  alternar();
}

preencherLinks();
atualizarSelo();
setInterval(atualizarSelo, 60000);
iniciarCalculadora();
iniciarMapa();
iniciarRevelar();
iniciarFab();
