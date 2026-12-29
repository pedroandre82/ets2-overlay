// server/index.js
// const { WebSocketServer } = require('ws');
import { WebSocketServer } from 'ws';
import { truckSimTelemetry, getData } from 'trucksim-telemetry';

const PORT = process.env.PORT || 8080;
const wss = new WebSocketServer({ port: PORT });
const telemetry = truckSimTelemetry();

// Função para converter BigInt em Number (ou String) antes de serializar
const safeStringify = (obj) => 
  JSON.stringify(obj, (key, value) => 
    typeof value === 'bigint' ? Number(value) : value
  );

// Função auxiliar para transmissão (broadcast) para todos os clientes conectados
function broadcast(message) {
  try {
    const payload = safeStringify(message);
    wss.clients.forEach((client) => {
    if (client.readyState === 1) { // 1 = OPEN
      client.send(payload);
    }
  });
  } catch (err) {
    console.error('[Server Error] Erro ao serializar ou transmitir mensagem:', err);
  }
}

// ===========================================================================
// 1. EVENTOS DO SISTEMA / SDK (Status da comunicação com o jogo)
// ===========================================================================
telemetry.on('connected', () => {
  console.log('[SDK] Conectado ao jogo (ETS2/ATS)!');
  broadcast({
    type: 'EVENT',
    name: 'SDK_STATUS',
    payload: { connected: true, timestamp: Date.now() },
  });
});

telemetry.on('disconnected', () => {
  console.log('[SDK] Desconectado do jogo.');
  broadcast({
    type: 'EVENT',
    name: 'SDK_STATUS',
    payload: { connected: false, timestamp: Date.now() },
  });
});

telemetry.on('pause', (isPaused) => {
  console.log(`[Event] Jogo ${isPaused ? 'pausado' : 'retomado'}`);
  broadcast({
    type: 'EVENT',
    name: 'PAUSE_STATUS',
    payload: { isPaused },
  });
});

// ===========================================================================
// 2. EVENTOS PONTUAIS DO JOGO (Disparos Discretos via WebSocket)
// ===========================================================================

// Transição no limite de velocidade da via
telemetry.on('speed-limit', (speedLimit) => {
  console.log(`[Event] Mudança de Limite de Velocidade: ${speedLimit} m/s`);
  broadcast({
    type: 'EVENT',
    name: 'SPEED_LIMIT_CHANGED',
    payload: { speedLimit },
  });
});

// Multa de trânsito recebida
telemetry.on('fined', (fineData) => {
  console.log('[Event] Multa recebida:', fineData);
  broadcast({
    type: 'EVENT',
    name: 'FINE_ISSUED',
    payload: fineData,
  });
});

// Praça de pedágio paga
telemetry.on('tollgate', (tollData) => {
  console.log('[Event] Pedágio pago:', tollData);
  broadcast({
    type: 'EVENT',
    name: 'TOLLGATE_PAID',
    payload: tollData,
  });
});

// Travessia de Balsa (Ferry)
telemetry.on('ferry', (ferryData) => {
  console.log('[Event] Embarque em Balsa:', ferryData);
  broadcast({
    type: 'EVENT',
    name: 'FERRY_TRIP',
    payload: ferryData,
  });
});

// Transporte por Trem
telemetry.on('train', (trainData) => {
  console.log('[Event] Transporte por Trem:', trainData);
  broadcast({
    type: 'EVENT',
    name: 'TRAIN_TRIP',
    payload: trainData,
  });
});

// Pagamento de abastecimento concluído
telemetry.on('refuel-paid', (refuelData) => {
  console.log('[Event] Abastecimento concluído:', refuelData);
  broadcast({
    type: 'EVENT',
    name: 'REFUEL_PAID',
    payload: refuelData,
  });
});

// Frete: Início, Entrega e Cancelamento
telemetry.on('job-started', (jobData) => {
  console.log('[Event] Frete iniciado:', jobData);
  broadcast({
    type: 'EVENT',
    name: 'JOB_STARTED',
    payload: jobData,
  });
});

telemetry.on('job-delivered', (deliveryData) => {
  console.log('[Event] Frete entregue com sucesso:', deliveryData);
  broadcast({
    type: 'EVENT',
    name: 'JOB_DELIVERED',
    payload: deliveryData,
  });
});

telemetry.on('job-cancelled', (cancelData) => {
  console.log('[Event] Frete cancelado:', cancelData);
  broadcast({
    type: 'EVENT',
    name: 'JOB_CANCELLED',
    payload: cancelData,
  });
});

// ===========================================================================
// 3. FLUXO CONTÍNUO DE TELEMETRIA (Snapshot a cada 50ms / 20 Hz)
// ===========================================================================
setInterval(() => {
  // Economiza recursos se não houver clientes ouvindo
  if (wss.clients.size === 0) return;

  try {
    const rawData = getData();
    if (rawData) {
      broadcast({
        type: 'TELEMETRY',
        payload: rawData,
      });
    }
  } catch (err) {
    console.error('[Server Error] Falha ao ler dados de telemetria:', err);
  }
}, 50);

// ===========================================================================
// 4. CICLO DE VIDA DAS CONEXÕES WEBSOCKET
// ===========================================================================
wss.on('connection', (ws) => {
  console.log(`[WebSocket] Overlay conectado (${wss.clients.size} ativo(s))`);

  // Envia snapshot inicial imediatamente ao conectar para o gadget não aguardar 50ms
  const initialData = getData();
  if (initialData) {
    ws.send(
      safeStringify({
        type: 'TELEMETRY',
        payload: initialData,
      })
    );
  }

  ws.on('close', () => {
    console.log(`[WebSocket] Overlay desconectado (${wss.clients.size} ativo(s))`);
  });
});

console.log(`🚀 Servidor de Telemetria rodando na porta ${PORT}`);
