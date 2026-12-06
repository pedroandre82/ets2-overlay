'use client';

import React, { useState, useEffect } from 'react';
import { GadgetProps } from '@/types/gadget';

// ============================================================================
// ESTRUTURA DE DADOS EDITÁVEIS PARA TESTE
// ============================================================================
export interface EditableWheel {
  id: number;
  positionZ: number;
  lift: boolean;
  powered?: boolean;
  steerable?: boolean;
}

export interface EditableTrailer {
  id: string;
  hookPositionZ: number;
  wheelRadius: number;
  wheels: EditableWheel[];
}

export interface EditableRigState {
  truckHookPositionZ: number;
  truckWheelRadius: number;
  truckWheels: EditableWheel[];
  trailers: EditableTrailer[];
}

export interface DevControlPanelProps extends GadgetProps {
  /** Callback disparado quando o modo (LIVE vs SNAPSHOT) muda */
  onModeChange?: (mode: 'LIVE' | 'SNAPSHOT') => void;
  /** Callback disparado quando os dados editados do SNAPSHOT mudam */
  onDataChange?: (data: EditableRigState | null) => void;
}

export const DevControlPanel: React.FC<DevControlPanelProps> = ({
  isDemoMode = false,
  data,
  onModeChange,
  onDataChange,
}) => {
  // Mode: 'LIVE' (Jogo) vs 'SNAPSHOT' (Dados Locais / Editados)
  const [mode, setMode] = useState<'LIVE' | 'SNAPSHOT'>('LIVE');
  const [rawJsonText, setRawJsonText] = useState<string>('');
  const [jsonError, setJsonError] = useState<string | null>(null);

  // Estado dos dados extraídos e editáveis
  const [rigState, setRigState] = useState<EditableRigState>({
    truckHookPositionZ: 1.85,
    truckWheelRadius: 0.506,
    truckWheels: [
      { id: 0, positionZ: -1.64, lift: false, steerable: true, powered: false },
      { id: 1, positionZ: -1.64, lift: false, steerable: true, powered: false },
      { id: 2, positionZ: 1.51, lift: false, steerable: false, powered: true },
      { id: 3, positionZ: 1.51, lift: false, steerable: false, powered: true },
      { id: 4, positionZ: 2.81, lift: true, steerable: false, powered: false },
      { id: 5, positionZ: 2.81, lift: true, steerable: false, powered: false },
    ],
    trailers: [
      {
        id: 'trailer-0',
        hookPositionZ: -5.06,
        wheelRadius: 0.498,
        wheels: [
          { id: 0, positionZ: 0.81, lift: false },
          { id: 1, positionZ: 2.12, lift: false },
          { id: 2, positionZ: 3.43, lift: true },
        ],
      },
    ],
  });

  // Notifica o componente pai sobre mudanças de modo ou dados
  useEffect(() => {
    onModeChange?.(mode);
    if (mode === 'SNAPSHOT') {
      onDataChange?.(rigState);
    } else {
      onDataChange?.(null);
    }
  }, [mode, rigState, onModeChange, onDataChange]);

  // --------------------------------------------------------------------------
  // PARSER DE JSON (Bruto da SDK ou Normalizado)
  // --------------------------------------------------------------------------
  const parseAndApplyJson = (text: string) => {
    try {
      setJsonError(null);
      const parsed = JSON.parse(text);

      // Extração do Caminhão
      const truckHookZ = Number(parsed.truckHookPositionZ ?? parsed.truck?.hookPositionZ ?? 1.85);

      // Raio da roda do caminhão
      let truckRadius = 0.506;
      if (Array.isArray(parsed.truckWheelRadius)) truckRadius = parsed.truckWheelRadius;
      else if (parsed.truckWheelRadius) truckRadius = Number(parsed.truckWheelRadius);

      // Posição Z das rodas do caminhão
      const truckWheelZArray: number[] = parsed.truckWheelPositionZ ?? [];
      const truckWheelsData: EditableWheel[] = [];

      if (truckWheelZArray.length > 0) {
        // Agrupa rodas por pares/eixos ou lê array
        truckWheelZArray.forEach((zVal, idx) => {
          const isLifted = Boolean(
            parsed.truckWheelLifted?.[idx] ||
            (parsed.truckWheels?.[idx]?.lift ?? 0) > 0.1 ||
            parsed.truckWheels?.[idx]?.onGround === false
          );
          const isPowered = Boolean(parsed.truckWheelPowered?.[idx] ?? parsed.truckWheels?.[idx]?.powered);
          const isSteerable = Boolean(parsed.truckWheelSteerable?.[idx] ?? parsed.truckWheels?.[idx]?.steerable);

          truckWheelsData.push({
            id: idx,
            positionZ: Number(zVal),
            lift: isLifted,
            powered: isPowered,
            steerable: isSteerable,
          });
        });
      }

      // Extração de Reboques
      const trailersArray: EditableTrailer[] = [];
      const rawTrailers = parsed.trailers ?? (parsed.trailer ? [parsed.trailer] : []);

      rawTrailers.forEach((tr: any, trIdx: number) => {
        if (tr.attached === false) return; // Ignora se não estiver acoplado

        const hookZ = Number(tr.hookPositionZ ?? -5.06);
        let trRadius = 0.498;
        if (Array.isArray(tr.wheelRadius)) trRadius = tr.wheelRadius;
        else if (tr.wheelRadius) trRadius = Number(tr.wheelRadius);

        const trWheelZArray: number[] = tr.wheelPositionZ ?? [];
        const trWheelsData: EditableWheel[] = [];

        trWheelZArray.forEach((zVal, wIdx) => {
          // Ignora posições nulas ou zeradas da SDK estática se excede wheelCount
          if (tr.wheelCount && wIdx >= tr.wheelCount) return;

          const isLifted = Boolean(
            tr.wheelLifted?.[wIdx] ||
            tr.wheelOnGround?.[wIdx] === false ||
            (tr.wheels?.[wIdx]?.lift ?? 0) > 0.1
          );

          trWheelsData.push({
            id: wIdx,
            positionZ: Number(zVal),
            lift: isLifted,
          });
        });

        trailersArray.push({
          id: `trailer-${trIdx}`,
          hookPositionZ: hookZ,
          wheelRadius: trRadius,
          wheels: trWheelsData,
        });
      });

      const newRigState: EditableRigState = {
        truckHookPositionZ: truckHookZ,
        truckWheelRadius: truckRadius,
        truckWheels: truckWheelsData.length > 0 ? truckWheelsData : rigState.truckWheels,
        trailers: trailersArray,
      };

      setRigState(newRigState);
      setMode('SNAPSHOT');
    } catch (err: any) {
      setJsonError(`Erro ao ler JSON: ${err?.message || 'Formato inválido'}`);
    }
  };

  // Carregamento de Arquivo Local (.json)
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        setRawJsonText(content);
        parseAndApplyJson(content);
      }
    };
    reader.readAsText(file);
  };

  // --------------------------------------------------------------------------
  // HANDLERS DE EDIÇÃO MANUAL DOS DADOS
  // --------------------------------------------------------------------------
  const updateTruckWheel = (idx: number, field: keyof EditableWheel, value: any) => {
    setRigState((prev) => {
      const updatedWheels = [...prev.truckWheels];
      updatedWheels[idx] = { ...updatedWheels[idx], [field]: value };
      return { ...prev, truckWheels: updatedWheels };
    });
  };

  const updateTrailerWheel = (trIdx: number, wIdx: number, field: keyof EditableWheel, value: any) => {
    setRigState((prev) => {
      const updatedTrailers = [...prev.trailers];
      const updatedWheels = [...updatedTrailers[trIdx].wheels];
      updatedWheels[wIdx] = { ...updatedWheels[wIdx], [field]: value };
      updatedTrailers[trIdx] = { ...updatedTrailers[trIdx], wheels: updatedWheels };
      return { ...prev, trailers: updatedTrailers };
    });
  };

  const updateTrailerProp = (trIdx: number, field: 'hookPositionZ' | 'wheelRadius', value: number) => {
    setRigState((prev) => {
      const updatedTrailers = [...prev.trailers];
      updatedTrailers[trIdx] = { ...updatedTrailers[trIdx], [field]: value };
      return { ...prev, trailers: updatedTrailers };
    });
  };

  return (
    <div className="w-full max-w-4xl mx-auto bg-slate-900/95 border border-slate-700 rounded-lg p-4 font-mono text-slate-200 shadow-2xl backdrop-blur-md select-none">
      {/* CABEÇALHO DO PAINEL DEV */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-cyan-400 animate-pulse" />
          <h2 className="text-sm font-black tracking-wider uppercase text-slate-100">
            Rig Geometry Dev Hub
          </h2>
        </div>

        {/* SELETOR DE MODO (LIVE VS SNAPSHOT) */}
        <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-md border border-slate-800">
          <button
            onClick={() => {
              setMode('LIVE');
              onModeChange?.('LIVE');
            }}
            className={`px-3 py-1 text-xs font-bold rounded transition-colors ${
              mode === 'LIVE'
                ? 'bg-emerald-500 text-slate-950 shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            LIVE (TELEMETRIA)
          </button>
          <button
            onClick={() => {
              setMode('SNAPSHOT');
              onModeChange?.('SNAPSHOT');
            }}
            className={`px-3 py-1 text-xs font-bold rounded transition-colors ${
              mode === 'SNAPSHOT'
                ? 'bg-cyan-500 text-slate-950 shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            SNAPSHOT / DEV
          </button>
        </div>
      </div>

      {/* ÁREA DE CARREGAMENTO DE ARQUIVO E PASTE */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        {/* Upload de Arquivo */}
        <div className="bg-slate-950/80 p-3 rounded border border-slate-800 flex flex-col justify-between">
          <div>
            <label className="text-xs font-bold text-slate-400 uppercase block mb-1">
              1. Selecionar Arquivo .JSON do Computador
            </label>
            <input
              type="file"
              accept=".json,.txt"
              onChange={handleFileUpload}
              className="text-xs text-slate-400 file:mr-2 file:py-1 file:px-3 file:rounded file:border-0 file:text-xs file:font-bold file:bg-slate-800 file:text-cyan-400 hover:file:bg-slate-700 cursor-pointer w-full"
            />
          </div>
          <span className="text-[10px] text-slate-500 mt-2">
            Carrega snapshots gravados do jogo ou json_bruto.txt.
          </span>
        </div>

        {/* Cole de Texto (Ctrl+C / Ctrl+V) */}
        <div className="bg-slate-950/80 p-3 rounded border border-slate-800 flex flex-col justify-between">
          <label className="text-xs font-bold text-slate-400 uppercase block mb-1">
            2. Colar JSON Bruto (Ctrl+V)
          </label>
          <div className="flex gap-2">
            <textarea
              rows={2}
              value={rawJsonText}
              onChange={(e) => setRawJsonText(e.target.value)}
              placeholder="Cole o JSON da telemetria aqui..."
              className="flex-1 bg-slate-900 border border-slate-800 rounded p-1.5 text-[10px] text-slate-300 focus:outline-none focus:border-cyan-500 font-mono resize-none"
            />
            <button
              onClick={() => parseAndApplyJson(rawJsonText)}
              className="bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-bold text-xs px-3 rounded transition-colors shrink-0"
            >
              Aplicar
            </button>
          </div>
        </div>
      </div>

      {/* Mensagem de Erro de Parsing */}
      {jsonError && (
        <div className="bg-red-500/10 border border-red-500/40 text-red-400 text-xs p-2 rounded mb-4 font-mono">
          ⚠️ {jsonError}
        </div>
      )}

      {/* PAINEL DE EDIÇÃO DOS DADOS EXTRAÍDOS */}
      <div className="bg-slate-950/90 rounded border border-slate-800 p-3 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-1">
          <h3 className="text-xs font-bold text-amber-400 uppercase">
            Dados de Geometria Extraídos (Editáveis em Tempo Real)
          </h3>
          <span className="text-[10px] text-slate-500">
            Altere qualquer campo abaixo para ver o gadget responder
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          {/* CAMINHÃO (TRUCK) */}
          <div className="bg-slate-900/80 p-2.5 rounded border border-slate-800 space-y-2">
            <div className="font-bold text-cyan-300 border-b border-slate-800 pb-1 flex justify-between">
              <span>🚚 CAMINHÃO (TRUCK)</span>
              <span className="text-[10px] text-slate-400">{rigState.truckWheels.length} rodas</span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div>
                <label className="text-[9px] text-slate-400 block">hookPositionZ</label>
                <input
                  type="number"
                  step="0.01"
                  value={rigState.truckHookPositionZ}
                  onChange={(e) =>
                    setRigState((prev) => ({ ...prev, truckHookPositionZ: Number(e.target.value) }))
                  }
                  className="w-full bg-slate-950 border border-slate-800 rounded px-1.5 py-0.5 text-slate-200 font-mono"
                />
              </div>

              <div>
                <label className="text-[9px] text-slate-400 block">wheelRadius</label>
                <input
                  type="number"
                  step="0.005"
                  value={rigState.truckWheelRadius}
                  onChange={(e) =>
                    setRigState((prev) => ({ ...prev, truckWheelRadius: Number(e.target.value) }))
                  }
                  className="w-full bg-slate-950 border border-slate-800 rounded px-1.5 py-0.5 text-slate-200 font-mono"
                />
              </div>
            </div>

            {/* Rodas do Caminhão */}
            <div className="space-y-1 mt-2">
              <span className="text-[10px] font-bold text-slate-400 block uppercase">
                Rodas / Eixos (Position Z):
              </span>
              <div className="max-h-36 overflow-y-auto space-y-1 pr-1">
                {rigState.truckWheels.map((w, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between bg-slate-950 px-2 py-1 rounded border border-slate-800 text-[10px]"
                  >
                    <span className="text-slate-400 w-12 font-bold">Roda #{idx}</span>
                    <input
                      type="number"
                      step="0.01"
                      value={w.positionZ}
                      onChange={(e) => updateTruckWheel(idx, 'positionZ', Number(e.target.value))}
                      className="w-20 bg-slate-900 border border-slate-800 rounded px-1 text-cyan-300 font-mono"
                    />
                    <label className="flex items-center gap-1 cursor-pointer text-amber-400 font-bold">
                      <input
                        type="checkbox"
                        checked={w.lift}
                        onChange={(e) => updateTruckWheel(idx, 'lift', e.target.checked)}
                        className="rounded accent-amber-500"
                      />
                      LIFTED
                    </label>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* REBOQUES (TRAILERS) */}
          <div className="bg-slate-900/80 p-2.5 rounded border border-slate-800 space-y-3">
            <div className="font-bold text-emerald-300 border-b border-slate-800 pb-1 flex justify-between">
              <span>📦 REBOQUES ({rigState.trailers.length})</span>
              <span className="text-[10px] text-slate-400">
                {rigState.trailers.length === 0 ? 'Nenhum acoplado' : `${rigState.trailers.length} acoplado(s)`}
              </span>
            </div>

            {rigState.trailers.length === 0 ? (
              <div className="text-[10px] text-slate-500 py-4 text-center">
                Sem reboques acoplados no snapshot atual.
              </div>
            ) : (
              rigState.trailers.map((tr, trIdx) => (
                <div key={tr.id} className="bg-slate-950/80 p-2 rounded border border-slate-800 space-y-1.5">
                  <div className="text-[10px] font-bold text-slate-300 uppercase">
                    Trailer #{trIdx + 1} ({tr.wheels.length} rodas)
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[10px]">
                    <div>
                      <label className="text-[9px] text-slate-400 block">hookPositionZ</label>
                      <input
                        type="number"
                        step="0.01"
                        value={tr.hookPositionZ}
                        onChange={(e) => updateTrailerProp(trIdx, 'hookPositionZ', Number(e.target.value))}
                        className="w-full bg-slate-900 border border-slate-800 rounded px-1.5 py-0.5 text-slate-200 font-mono"
                      />
                    </div>

                    <div>
                      <label className="text-[9px] text-slate-400 block">wheelRadius</label>
                      <input
                        type="number"
                        step="0.005"
                        value={tr.wheelRadius}
                        onChange={(e) => updateTrailerProp(trIdx, 'wheelRadius', Number(e.target.value))}
                        className="w-full bg-slate-900 border border-slate-800 rounded px-1.5 py-0.5 text-slate-200 font-mono"
                      />
                    </div>
                  </div>

                  {/* Rodas do Reboque */}
                  <div className="space-y-1 mt-1">
                    <span className="text-[9px] font-bold text-slate-400 block uppercase">
                      Rodas do Reboque (Position Z):
                    </span>
                    <div className="max-h-28 overflow-y-auto space-y-1 pr-1">
                      {tr.wheels.map((w, wIdx) => (
                        <div
                          key={wIdx}
                          className="flex items-center justify-between bg-slate-900 px-2 py-0.5 rounded border border-slate-800 text-[10px]"
                        >
                          <span className="text-slate-400 w-12 font-bold">Roda #{wIdx}</span>
                          <input
                            type="number"
                            step="0.01"
                            value={w.positionZ}
                            onChange={(e) => updateTrailerWheel(trIdx, wIdx, 'positionZ', Number(e.target.value))}
                            className="w-20 bg-slate-950 border border-slate-800 rounded px-1 text-emerald-300 font-mono"
                          />
                          <label className="flex items-center gap-1 cursor-pointer text-amber-400 font-bold">
                            <input
                              type="checkbox"
                              checked={w.lift}
                              onChange={(e) => updateTrailerWheel(trIdx, wIdx, 'lift', e.target.checked)}
                              className="rounded accent-amber-500"
                            />
                            LIFTED
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
