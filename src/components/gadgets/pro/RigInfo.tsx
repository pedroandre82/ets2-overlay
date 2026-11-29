'use client';

import React, { useMemo } from 'react';
import { GadgetProps } from '@/types/gadget';
import { NormalizedTelemetryData, WheelData, TrailerData } from '@/adapters/telemetryAdapter';

// ============================================================================
// CONFIGURAÇÃO DO GADGET (SLOT 360x90px)
// ============================================================================
// Valor de dano/desgaste que preenche 100% da barra gráfica (padrão: 30%)
const MAX_WEAR_SCALE = 30;

interface RigData {
  truckBrand: string;
  truckName: string;
  truckLicensePlate: string;
  truckLicensePlateCountryId: string;
  wearEnginePct: number;
  wearTransmissionPct: number;
  wearCabinPct: number;
  wearChassisPct: number;
  wearWheelsPct: number;
  liftAxle: boolean;
  truckWheels: WheelData[];
  trailers: TrailerData[];
}

export const RigInfo: React.FC<GadgetProps> = ({ isDemoMode = false, data }) => {
  // Estado simulado para o Modo DEMO
  const demoData: RigData = {
    truckBrand: 'Volvo',
    truckName: 'FH6',
    truckLicensePlate: 'MX62 SGK',
    truckLicensePlateCountryId: 'uk',
    wearEnginePct: 2,
    wearTransmissionPct: 1,
    wearCabinPct: 0,
    wearChassisPct: 4,
    wearWheelsPct: 18,
    liftAxle: false,
    truckWheels: [
      { radius: 0.5, positionX: -1, positionY: 0, positionZ: -1.7, suspDeflection: 0, velocity: 0, steering: 0, rotation: 0, lift: 0, liftOffset: 0, steerable: true, simulated: true, powered: false, liftable: false, onGround: true, substance: 1 },
      { radius: 0.5, positionX: 1, positionY: 0, positionZ: -1.7, suspDeflection: 0, velocity: 0, steering: 0, rotation: 0, lift: 0, liftOffset: 0, steerable: true, simulated: true, powered: false, liftable: false, onGround: true, substance: 1 },
      { radius: 0.5, positionX: -1, positionY: 0, positionZ: 1.4, suspDeflection: 0, velocity: 0, steering: 0, rotation: 0, lift: 0, liftOffset: 0, steerable: false, simulated: true, powered: true, liftable: false, onGround: true, substance: 1 },
      { radius: 0.5, positionX: 1, positionY: 0, positionZ: 1.4, suspDeflection: 0, velocity: 0, steering: 0, rotation: 0, lift: 0, liftOffset: 0, steerable: false, simulated: true, powered: true, liftable: false, onGround: true, substance: 1 },
      { radius: 0.5, positionX: -1, positionY: 0, positionZ: 2.7, suspDeflection: 0, velocity: 0, steering: 0, rotation: 0, lift: 0, liftOffset: 0, steerable: false, simulated: true, powered: false, liftable: true, onGround: true, substance: 1 },
      { radius: 0.5, positionX: 1, positionY: 0, positionZ: 2.7, suspDeflection: 0, velocity: 0, steering: 0, rotation: 0, lift: 0, liftOffset: 0, steerable: false, simulated: true, powered: false, liftable: true, onGround: true, substance: 1 },
    ],
    trailers: [
      {
        attached: true,
        id: 'vehicle.scs.lowbed',
        brand: '', brandId: 'scs', name: 'LWB', bodyType: 'lowbed', chainType: 'single',
        licensePlate: 'ZM 78 46', licensePlateCountry: 'Denmark', licensePlateCountryId: 'denmark',
        wearChassis: 0, wearWheels: 8, wearBody: 0, cargoDamage: 0, wheelCount: 6, worldX: 0, worldY: 0, worldZ: 0,
      },
    ],
  };

  const telemetryData = data as NormalizedTelemetryData | undefined;

  const currentData: RigData = isDemoMode
    ? demoData
    : {
        truckBrand: telemetryData?.truckBrand ?? 'Truck',
        truckName: telemetryData?.truckName ?? '',
        truckLicensePlate: telemetryData?.truckLicensePlate ?? '',
        truckLicensePlateCountryId: telemetryData?.truckLicensePlateCountryId ?? 'eu',
        wearEnginePct: telemetryData?.wearEnginePct ?? 0,
        wearTransmissionPct: telemetryData?.wearTransmissionPct ?? 0,
        wearCabinPct: telemetryData?.wearCabinPct ?? 0,
        wearChassisPct: telemetryData?.wearChassisPct ?? 0,
        wearWheelsPct: telemetryData?.wearWheelsPct ?? 0,
        liftAxle: telemetryData?.liftAxle ?? false,
        truckWheels: telemetryData?.truckWheels ?? [],
        trailers: telemetryData?.trailers ?? [],
      };

  // Reboques acoplados
  const attachedTrailers = useMemo(
    () => currentData.trailers.filter((t) => t.attached),
    [currentData.trailers]
  );
  const mainTrailer = attachedTrailers[0];

  // Verifica se há eixos elevados no conjunto
  const hasLiftedAxle = useMemo(() => {
    const truckLifted = currentData.truckWheels.some((w) => (w.lift ?? 0) > 0.1 || (!w.onGround && w.liftable));
    return truckLifted || currentData.liftAxle;
  }, [currentData.truckWheels, currentData.liftAxle]);

  // Função para renderizar as barras de desgaste ajustadas para a altura de 90px
  const renderWearBar = (label: string, pct: number) => {
    const fillWidth = Math.min(100, Math.round((pct / MAX_WEAR_SCALE) * 100));
    const isCritical = pct >= 15;

    return (
      <div className="flex items-center gap-1 text-[6.5px] font-bold leading-none">
        <span className="text-slate-400 w-4 shrink-0 uppercase">{label}</span>
        <div className="flex-1 h-1 bg-slate-950 rounded-full overflow-hidden border border-slate-800/80">
          <div
            className={`h-full transition-all duration-300 ${
              isCritical ? 'bg-red-500' : 'bg-cyan-400'
            }`}
            style={{ width: `${fillWidth}%` }}
          />
        </div>
        <span className={`w-4 text-right font-mono ${isCritical ? 'text-red-400' : 'text-slate-300'}`}>
          {pct}%
        </span>
      </div>
    );
  };

  return (
    <div className="w-full h-full bg-slate-900/80 border border-slate-700/60 rounded p-1 flex items-center justify-between select-none relative overflow-hidden backdrop-blur-sm font-mono">
      {/* Badge DEMO */}
      {isDemoMode && (
        <span className="absolute top-0.5 right-1 text-[6.5px] font-bold bg-amber-500/20 text-amber-400 px-1 rounded border border-amber-500/30 z-10">
          DEMO
        </span>
      )}

      {/* COLUNA ESQUERDA: CAMINHÃO */}
      <div className="w-[30%] h-full flex flex-col justify-between border-r border-slate-800/80 pr-1">
        <div>
          <div className="flex items-baseline gap-1 truncate">
            <span className="text-[9px] font-black text-slate-100 uppercase">{currentData.truckBrand}</span>
            <span className="text-[7.5px] font-bold text-cyan-400 truncate">{currentData.truckName}</span>
          </div>

          {/* Placa do Caminhão */}
          {currentData.truckLicensePlate && (
            <div className="inline-flex items-center gap-0.5 bg-slate-950 border border-slate-700/80 rounded px-1 py-0.2 mt-0.5">
              <span className="text-[5.5px] font-bold bg-blue-600 text-white px-0.5 rounded-sm uppercase">
                {currentData.truckLicensePlateCountryId || 'EU'}
              </span>
              <span className="text-[6.5px] font-extrabold text-slate-200 tracking-wider">
                {currentData.truckLicensePlate}
              </span>
            </div>
          )}
        </div>

        {/* 5 Barras de Desgaste do Caminhão */}
        <div className="space-y-0.5">
          {renderWearBar('ENG', currentData.wearEnginePct)}
          {renderWearBar('TRN', currentData.wearTransmissionPct)}
          {renderWearBar('CAB', currentData.wearCabinPct)}
          {renderWearBar('CHS', currentData.wearChassisPct)}
          {renderWearBar('WHL', currentData.wearWheelsPct)}
        </div>
      </div>

      {/* COLUNA CENTRAL: ESQUEMA VISUAL 2D */}
      <div className="w-[40%] h-full flex flex-col justify-between items-center px-1 border-r border-slate-800/80">
        <div className="h-2.5 flex items-center justify-center">
          {hasLiftedAxle && (
            <span className="text-[6px] font-extrabold bg-amber-500/20 text-amber-300 px-1 py-0.1 rounded border border-amber-500/40">
              LIFTED
            </span>
          )}
        </div>

        <div className="w-full flex-1 flex items-center justify-center my-0.5">
          <svg viewBox="0 0 160 45" className="w-full h-full max-h-[42px]">
            {/* Cabine */}
            <path
              d="M 5 15 L 18 15 L 18 33 L 5 33 C 2 33 2 15 5 15 Z"
              fill="none"
              stroke="#94a3b8"
              strokeWidth="1.2"
            />

            {/* Rodas do Caminhão */}
            <circle cx="8" cy="35" r="3" fill="#1e293b" stroke="#cbd5e1" strokeWidth="1" />
            <circle cx="28" cy="35" r="3" fill="#1e293b" stroke="#cbd5e1" strokeWidth="1" />
            <circle cx="36" cy="35" r="3" fill="#1e293b" stroke="#cbd5e1" strokeWidth="1" />

            {/* Reboque */}
            {mainTrailer ? (
              <g>
                <line x1="38" y1="28" x2="45" y2="28" stroke="#64748b" strokeWidth="1.5" />

                <rect
                  x="45"
                  y="15"
                  width="105"
                  height="18"
                  rx="1"
                  fill="none"
                  stroke="#94a3b8"
                  strokeWidth="1.2"
                />

                <circle
                  cx="120"
                  cy={hasLiftedAxle ? '32' : '35'}
                  r="3"
                  fill="#1e293b"
                  stroke={hasLiftedAxle ? '#f59e0b' : '#cbd5e1'}
                  strokeWidth="1"
                />
                <circle cx="132" cy="35" r="3" fill="#1e293b" stroke="#cbd5e1" strokeWidth="1" />
                <circle cx="144" cy="35" r="3" fill="#1e293b" stroke="#cbd5e1" strokeWidth="1" />
              </g>
            ) : (
              <text x="80" y="27" textAnchor="middle" fill="#64748b" fontSize="7" fontWeight="bold">
                NO TRAILER
              </text>
            )}
          </svg>
        </div>

        <div className="text-[6.5px] font-bold text-slate-500 uppercase">
          {mainTrailer ? (attachedTrailers.length > 1 ? 'DOUBLE RIG' : 'SINGLE RIG') : 'SOLO TRUCK'}
        </div>
      </div>

      {/* COLUNA DIREITA: REBOQUE & CARGA */}
      <div className="w-[30%] h-full flex flex-col justify-between pl-1">
        <div>
          <div className="text-[8.5px] font-black text-slate-200 uppercase truncate">
            {mainTrailer ? mainTrailer.bodyType || mainTrailer.name || 'TRAILER' : 'NO REBOQUE'}
          </div>

          {/* Placas dos Reboques */}
          {attachedTrailers.length > 0 ? (
            <div className="space-y-0.5 mt-0.5">
              {attachedTrailers.map((tr, idx) => (
                <div key={idx} className="inline-flex items-center gap-0.5 bg-slate-950 border border-slate-700/80 rounded px-1 py-0.2 block w-fit">
                  <span className="text-[5.5px] font-bold bg-blue-600 text-white px-0.5 rounded-sm uppercase">
                    {tr.licensePlateCountryId || 'EU'}
                  </span>
                  <span className="text-[6.5px] font-extrabold text-slate-200 tracking-wider">
                    {tr.licensePlate || 'NO PLATE'}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <span className="text-[6.5px] text-slate-600 font-bold block mt-0.5">--</span>
          )}
        </div>

        {/* 3 Barras de Desgaste do Reboque */}
        <div className="space-y-0.5">
          {renderWearBar('BDY', mainTrailer?.wearBody ?? 0)}
          {renderWearBar('CHS', mainTrailer?.wearChassis ?? 0)}
          {renderWearBar('WHL', mainTrailer?.wearWheels ?? 0)}
        </div>
      </div>
    </div>
  );
};
