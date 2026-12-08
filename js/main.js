'use strict';

/* ===== Configuração: edite só aqui ===== */
const WHATSAPP = '5511900000000';   // CONFIRMAR: número real (DDI+DDD+número, só dígitos)
const TELEFONE = '';                // CONFIRMAR: ex. '551123456789'. Vazio = não aparece na página
const AVALIACAO_URL = '#';          // CONFIRMAR: link de avaliação do Google
const MENSAGEM_WHATS = 'Olá! Vi o site do Halos Park e queria uma informação.';
const MAPA_URL = 'https://www.google.com/maps?q=Rua+Dr.+Zuquim,+449,+Santana,+S%C3%A3o+Paulo,+SP&output=embed';

const PRECO_PRIMEIRA_HORA = 14;
const PRECO_HORA_ADICIONAL = 4;
const HORAS_MIN = 1;
const HORAS_MAX = 12;

const FUSO = 'America/Sao_Paulo';
// Horários por dia da semana (0 = domingo ... 6 = sábado). null = sem funcionamento conhecido.
// CONFIRMAR: sábado, domingo e feriados. Para incluir o sábado: 6: { abre: '07:30', fecha: '13:00' }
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
const NOMES_DIA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

/* ===== Links de contato ===== */
const $$ = (seletor) => document.querySelectorAll(seletor);

function preencherLinks() {
  const whats = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(MENSAGEM_WHATS)}`;
  $$('[data-whats]').forEach((a) => { a.href = whats; });
  $$('[data-avaliacao]').forEach((a) => { a.href = AVALIACAO_URL; });
  if (TELEFONE) {
    $$('[data-tel]').forEach((a) => {
      a.href = `tel:+${TELEFONE}`;
      a.textContent = `+${TELEFONE}`;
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

function agoraEmSaoPaulo() {
  const partes = new Intl.DateTimeFormat('en-US', {
    timeZone: FUSO, weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23',
  }).formatToParts(new Date());
  const valor = (tipo) => partes.find((p) => p.type === tipo).value;
  const dia = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(valor('weekday'));
  return { dia, min: (Number(valor('hour')) % 24) * 60 + Number(valor('minute')) };
}

function estadoAtual() {
  const { dia, min } = agoraEmSaoPaulo();
  const hoje = HORARIOS[dia];
  if (hoje) {
    const fecha = minutos(hoje.fecha);
    if (min >= minutos(hoje.abre) && min < fecha) {
      return fecha - min < AVISO_FECHANDO_MIN
        ? { aberto: true, texto: `Fecha às ${rotuloHora(fecha)}` }
        : { aberto: true, texto: 'Aberto agora' };
    }
  }
  for (let d = 0; d <= 7; d++) {
    const h = HORARIOS[(dia + d) % 7];
    if (h && (d > 0 || min < minutos(h.abre))) {
      const quando = d === 0 ? 'hoje' : d === 1 ? 'amanhã' : NOMES_DIA[(dia + d) % 7];
      return { aberto: false, texto: `Fechado · abre ${quando} às ${rotuloHora(minutos(h.abre))}` };
    }
  }
  return { aberto: false, texto: 'Fechado' };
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
