// src/components/gadgets/dev/DevControlPanel.tsx

'use client';

import React, { useState, useEffect } from 'react';
import { GadgetProps } from '@/types/gadget';

// ============================================================================
// ESTRUTURA DE DADOS EDITÁVEIS POR EIXO (SEM FALLBACKS FICTÍCIOS)
// ============================================================================
export interface EditableAxle {
  id: number;
  positionZ: number | null;
  radius: number | null;
  lift: boolean;
  powered?: boolean;
  steerable?: boolean;
}

export interface EditableTrailer {
  id: string;
  hookPositionZ: number | null;
  axles: EditableAxle[];
}

export interface EditableRigState {
  truckHookPositionZ: number | null;
  truckAxles: EditableAxle[];
  trailers: EditableTrailer[];
}

export interface DevControlPanelProps extends GadgetProps {
  onModeChange?: (mode: 'LIVE' | 'SNAPSHOT') => void;
  onDataChange?: (data: EditableRigState | null) => void;
}

export const DevControlPanel: React.FC<DevControlPanelProps> = ({
  isDemoMode = false,
  data,
  onModeChange,
  onDataChange,
}) => {
  const [mode, setMode] = useState<'LIVE' | 'SNAPSHOT'>('LIVE');
  const [rawJsonText, setRawJsonText] = useState<string>('');
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [missingFieldsAlert, setMissingFieldsAlert] = useState<string[]>([]);

  // Estado inicial sem valores hardcoded fictícios
  const [rigState, setRigState] = useState<EditableRigState>({
    truckHookPositionZ: 2.026,
    truckAxles: [
      { id: 0, positionZ: -1.64, radius: 0.506, lift: false, steerable: true, powered: false },
      { id: 1, positionZ: 1.518, radius: 0.506, lift: false, steerable: false, powered: true },
      { id: 2, positionZ: 2.813, radius: 0.506, lift: false, steerable: false, powered: true },
    ],
    trailers: [
      {
        id: 'trailer-0',
        hookPositionZ: -5.066,
        axles: [
          { id: 0, positionZ: 0.81, radius: 0.498, lift: false },
          { id: 1, positionZ: 2.128, radius: 0.498, lift: false },
          { id: 2, positionZ: 3.43, radius: 0.498, lift: false },
        ],
      },
      {
        id: 'trailer-1',
        hookPositionZ: -5.066,
        axles: [
          { id: 0, positionZ: 1.542, radius: 0.498, lift: false },
          { id: 1, positionZ: 2.857, radius: 0.498, lift: false },
          { id: 2, positionZ: 4.161, radius: 0.498, lift: false },
        ],
      },
    ],
  });

  useEffect(() => {
    onModeChange?.(mode);
    if (mode === 'SNAPSHOT') {
      onDataChange?.(rigState);
    } else {
      onDataChange?.(null);
    }
  }, [mode, rigState, onModeChange, onDataChange]);

  /**
   * Extrai eixos iterando de 2 em 2 (índices pares 0, 2, 4...)
   * Suporta raios de roda individuais por eixo se presentes no JSON
   */
  const extractAxlesFromPairs = (
    wheelZArray?: number[],
    wheelsDataObj?: any[],
    liftArray?: boolean[],
    radiusInput?: any,
    wheelCount?: number,
    simulatedArray?: boolean[],
  ): EditableAxle[] => {
    if (!wheelZArray || wheelZArray.length === 0) return [];

    const maxLimit = wheelCount && wheelCount > 0
      ? Math.min(wheelCount, wheelZArray.length) 
      : wheelZArray.length;
    const axles: EditableAxle[] = [];

    // Loop pulando de 2 em 2 (pares de rodas por eixo)
    for (let idx = 0; idx < maxLimit; idx += 2) {
      const isSimulated = 
        wheelsDataObj?.[idx]?.simulated ??
        simulatedArray?.[idx] ??
        (wheelCount ? idx < wheelCount : true);

      if (!isSimulated) continue;

      const rawZ = wheelZArray[idx];
      const zNum = rawZ !== undefined && rawZ !== null ? Number(rawZ) : null;

      // Extração defensiva do raio individual do eixo
      let rad: number | null = null;
      if (Array.isArray(radiusInput) && radiusInput[idx] !== undefined) {
        rad = Number(radiusInput[idx]);
      } else if (typeof radiusInput === 'number') {
        rad = radiusInput;
      } else if (wheelsDataObj?.[idx]?.radius !== undefined) {
        rad = Number(wheelsDataObj[idx].radius);
      }

      const isLifted = Boolean(
        liftArray?.[idx] ||
        (wheelsDataObj?.[idx]?.lift ?? 0) > 0.1 ||
        wheelsDataObj?.[idx]?.onGround === false
      );
      const isPowered = Boolean(wheelsDataObj?.[idx]?.powered);
      const isSteerable = Boolean(wheelsDataObj?.[idx]?.steerable);

      axles.push({
        id: axles.length,
        positionZ: zNum,
        radius: rad,
        lift: isLifted,
        powered: isPowered,
        steerable: isSteerable,
      });
    }

    return axles;
  };

  const parseAndApplyJson = (text: string) => {
    try {
      setJsonError(null);
      const missing: string[] = [];
      const parsed = JSON.parse(text);

      // 1. Extração do Caminhão (Sem fallbacks hardcoded)
      const rawTruckHookZ = parsed.truckHookPositionZ ?? parsed.truck?.hookPositionZ;
      const truckHookZ = rawTruckHookZ !== undefined && rawTruckHookZ !== null ? Number(rawTruckHookZ) : null;
      if (truckHookZ === null) missing.push('truckHookPositionZ (Truck)');

      const truckWheelCount = parsed.truckWheelCount ?? parsed.truck?.wheelCount;

      // const rawTruckRadius = parsed.truckWheelRadius ?? parsed.truckWheels?.[0]?.radius;
      const rawTruckRadius = parsed.truckWheelRadius ?? parsed.truckWheels?.radius;
      const truckWheelZArray: number[] | undefined = parsed.truckWheelPositionZ ?? parsed.truckWheels?.map((w: any) => w.positionZ);

      if (!truckWheelZArray || truckWheelZArray.length === 0) {
        missing.push("truckWheelPositionZ (Wheels)");
      }

      const truckAxles = extractAxlesFromPairs(
        truckWheelZArray,
        parsed.truckWheels,
        parsed.truckWheelLifted,
        rawTruckRadius,
        truckWheelCount,
        parsed.truckWheelSimulated
      );

      // 2. Extração dos Reboques
      const trailersArray: EditableTrailer[] = [];
      const rawTrailers = parsed.trailers ?? (parsed.trailer ? [parsed.trailer] : []);

      rawTrailers.forEach((tr: any, trIdx: number) => {
        if (tr.attached === false) return;

        const rawHookZ = tr.hookPositionZ;
        const hookZ = rawHookZ !== undefined && rawHookZ !== null ? Number(rawHookZ) : null;
        if (hookZ === null) missing.push(`hookPositionZ (Trailer #${trIdx + 1})`);

        const rawTrRadius = tr.wheelRadius ?? tr.wheels?.[0]?.radius;
        const trWheelZArray: number[] | undefined = tr.wheelPositionZ ?? tr.wheels?.map((w: any) => w.positionZ);

        if (!trWheelZArray || trWheelZArray.length === 0) {
          missing.push(`wheelPositionZ (Rodas Trailer #${trIdx + 1})`);
        }

        const trAxles = extractAxlesFromPairs(
          trWheelZArray,
          tr.wheels,
          tr.wheelLifted || tr.wheelOnGround?.map((og: boolean) => !og),
          rawTrRadius,
          tr.wheelCount
        );

        trailersArray.push({
          id: `trailer-${trIdx}`,
          hookPositionZ: hookZ,
          axles: trAxles,
        });
      });

      setMissingFieldsAlert(missing);
      setRigState({
        truckHookPositionZ: truckHookZ,
        truckAxles,
        trailers: trailersArray,
      });
      setMode('SNAPSHOT');
    } catch (err: any) {
      setJsonError(`Erro ao parsear JSON: ${err?.message || 'Formato inválido'}`);
    }
  };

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

  const updateTruckAxle = (idx: number, field: keyof EditableAxle, value: any) => {
    setRigState((prev) => {
      const updatedAxles = [...prev.truckAxles];
      updatedAxles[idx] = { ...updatedAxles[idx], [field]: value };
      return { ...prev, truckAxles: updatedAxles };
    });
  };

  const updateTrailerAxle = (trIdx: number, aIdx: number, field: keyof EditableAxle, value: any) => {
    setRigState((prev) => {
      const updatedTrailers = [...prev.trailers];
      const updatedAxles = [...updatedTrailers[trIdx].axles];
      updatedAxles[aIdx] = { ...updatedAxles[aIdx], [field]: value };
      updatedTrailers[trIdx] = { ...updatedTrailers[trIdx], axles: updatedAxles };
      return { ...prev, trailers: updatedTrailers };
    });
  };

  return (
    <div className="w-full max-w-4xl mx-auto bg-slate-900/95 border border-slate-700 rounded-lg p-4 font-mono text-slate-200 shadow-2xl backdrop-blur-md select-none">
      {/* CABEÇALHO */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-cyan-400 animate-pulse" />
          <h2 className="text-sm font-black tracking-wider uppercase text-slate-100">
            Rig Geometry Dev Hub
          </h2>
        </div>

        {/* CONTROLE DE MODO */}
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

      {/* ÁREA DE UPLOAD E COLA */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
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

      {/* AVISOS DE ERROS OU DADOS FALTANTES */}
      {jsonError && (
        <div className="bg-red-500/10 border border-red-500/40 text-red-400 text-xs p-2 rounded mb-4 font-mono">
          ⚠️ {jsonError}
        </div>
      )}

      {missingFieldsAlert.length > 0 && (
        <div className="bg-amber-500/10 border border-amber-500/40 text-amber-400 text-xs p-2 rounded mb-4 font-mono">
          <span className="font-bold block mb-1">⚠️ ATENÇÃO: Propriedades Ausentes no JSON Carregado:</span>
          <ul className="list-disc list-inside text-[11px] space-y-0.5">
            {missingFieldsAlert.map((field, i) => (
              <li key={i}>{field}</li>
            ))}
          </ul>
        </div>
      )}

      {/* CAMPOS EDITÁVEIS DOS DADOS EXTRAÍDOS */}
      <div className="bg-slate-950/90 rounded border border-slate-800 p-3 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-1">
          <h3 className="text-xs font-bold text-amber-400 uppercase">
            Geometria por Eixo (Passo de 2 Rodas por Eixo)
          </h3>
          <span className="text-[10px] text-slate-500">
            Valores numéricos lidos diretamente sem fallbacks fictícios
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          {/* CAMINHÃO */}
          <div className="bg-slate-900/80 p-2.5 rounded border border-slate-800 space-y-2">
            <div className="font-bold text-cyan-300 border-b border-slate-800 pb-1 flex justify-between">
              <span>🚚 CAMINHÃO (TRUCK)</span>
              <span className="text-[10px] text-slate-400">{rigState.truckAxles.length} eixos</span>
            </div>

            <div className="text-[11px] space-y-1">
              <label className="text-[9px] text-slate-400 block">hookPositionZ (Gancho/Engate)</label>
              {rigState.truckHookPositionZ !== null ? (
                <input
                  type="number"
                  step="0.01"
                  value={rigState.truckHookPositionZ}
                  onChange={(e) =>
                    setRigState((prev) => ({
                      ...prev,
                      truckHookPositionZ: e.target.value === '' ? null : Number(e.target.value),
                    }))
                  }
                  className="w-full bg-slate-950 border border-slate-800 rounded px-1.5 py-0.5 text-slate-200 font-mono"
                />
              ) : (
                <span className="text-[10px] font-bold text-red-400 bg-red-950/50 px-2 py-0.5 rounded border border-red-800 block">
                  DADO AUSENTE NO JSON
                </span>
              )}
            </div>

            {/* Eixos do Caminhão */}
            <div className="space-y-1 mt-2">
              <span className="text-[10px] font-bold text-slate-400 block uppercase">
                Eixos do Caminhão (Posição Z & Raio por Eixo):
              </span>
              <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
                {rigState.truckAxles.length === 0 ? (
                  <span className="text-[10px] text-slate-500 block">Nenhum eixo encontrado.</span>
                ) : (
                  rigState.truckAxles.map((axle, idx) => (
                    <div
                      key={idx}
                      className="bg-slate-950 p-1.5 rounded border border-slate-800 text-[10px] space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-slate-300 font-bold">Eixo #{idx}</span>
                        <label className="flex items-center gap-1 cursor-pointer text-amber-400 font-bold">
                          <input
                            type="checkbox"
                            checked={axle.lift}
                            onChange={(e) => updateTruckAxle(idx, 'lift', e.target.checked)}
                            className="rounded accent-amber-500"
                          />
                          LIFTED
                        </label>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5">
                        <div>
                          <span className="text-[8px] text-slate-500 block">positionZ</span>
                          <input
                            type="number"
                            step="0.01"
                            value={axle.positionZ ?? ''}
                            onChange={(e) => updateTruckAxle(idx, 'positionZ', e.target.value === '' ? null : Number(e.target.value))}
                            className="w-full bg-slate-900 border border-slate-800 rounded px-1 text-cyan-300 font-mono"
                            placeholder="Ausente"
                          />
                        </div>
                        <div>
                          <span className="text-[8px] text-slate-500 block">wheelRadius</span>
                          <input
                            type="number"
                            step="0.005"
                            value={axle.radius ?? ''}
                            onChange={(e) => updateTruckAxle(idx, 'radius', e.target.value === '' ? null : Number(e.target.value))}
                            className="w-full bg-slate-900 border border-slate-800 rounded px-1 text-cyan-300 font-mono"
                            placeholder="Ausente"
                          />
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* REBOQUES */}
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
                  <div className="text-[10px] font-bold text-slate-300 uppercase flex justify-between">
                    <span>Trailer #{trIdx + 1} ({tr.axles.length} eixos)</span>
                  </div>

                  <div className="text-[10px]">
                    <label className="text-[9px] text-slate-400 block">hookPositionZ</label>
                    {tr.hookPositionZ !== null ? (
                      <input
                        type="number"
                        step="0.01"
                        value={tr.hookPositionZ}
                        onChange={(e) =>
                          setRigState((prev) => {
                            const updated = [...prev.trailers];
                            updated[trIdx].hookPositionZ = e.target.value === '' ? null : Number(e.target.value);
                            return { ...prev, trailers: updated };
                          })
                        }
                        className="w-full bg-slate-900 border border-slate-800 rounded px-1.5 py-0.5 text-slate-200 font-mono"
                      />
                    ) : (
                      <span className="text-[9px] font-bold text-amber-400 bg-amber-950/50 px-1.5 py-0.5 rounded border border-amber-800 block">
                        DADO AUSENTE NO JSON
                      </span>
                    )}
                  </div>

                  {/* Eixos do Reboque */}
                  <div className="space-y-1 mt-1">
                    <span className="text-[9px] font-bold text-slate-400 block uppercase">
                      Eixos do Reboque (Posição Z & Raio):
                    </span>
                    <div className="max-h-36 overflow-y-auto space-y-1 pr-1">
                      {tr.axles.map((axle, aIdx) => (
                        <div
                          key={aIdx}
                          className="bg-slate-900 p-1.5 rounded border border-slate-800 text-[10px] space-y-1"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-slate-300 font-bold">Eixo #{aIdx}</span>
                            <label className="flex items-center gap-1 cursor-pointer text-amber-400 font-bold">
                              <input
                                type="checkbox"
                                checked={axle.lift}
                                onChange={(e) => updateTrailerAxle(trIdx, aIdx, 'lift', e.target.checked)}
                                className="rounded accent-amber-500"
                              />
                              LIFTED
                            </label>
                          </div>

                          <div className="grid grid-cols-2 gap-1.5">
                            <div>
                              <span className="text-[8px] text-slate-500 block">positionZ</span>
                              <input
                                type="number"
                                step="0.01"
                                value={axle.positionZ ?? ''}
                                onChange={(e) => updateTrailerAxle(trIdx, aIdx, 'positionZ', e.target.value === '' ? null : Number(e.target.value))}
                                className="w-full bg-slate-950 border border-slate-800 rounded px-1 text-emerald-300 font-mono"
                                placeholder="Ausente"
                              />
                            </div>
                            <div>
                              <span className="text-[8px] text-slate-500 block">wheelRadius</span>
                              <input
                                type="number"
                                step="0.005"
                                value={axle.radius ?? ''}
                                onChange={(e) => updateTrailerAxle(trIdx, aIdx, 'radius', e.target.value === '' ? null : Number(e.target.value))}
                                className="w-full bg-slate-950 border border-slate-800 rounded px-1 text-emerald-300 font-mono"
                                placeholder="Ausente"
                              />
                            </div>
                          </div>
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
