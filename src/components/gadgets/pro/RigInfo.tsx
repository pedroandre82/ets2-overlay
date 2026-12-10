'use client';

import React, { useMemo } from 'react';
import { GadgetProps } from '@/types/gadget';
import { EditableRigState } from '@/components/gadgets/dev/DevControlPanel';

interface ProcessedAxle {
  id: string;
  globalZ: number;
  positionY: number;
  radius: number;
  lifted: boolean;
  steerable: boolean;
  powered: boolean;
}

interface ProcessedUnit {
  type: 'TRUCK' | 'TRAILER';
  label: string;
  minZ: number;
  maxZ: number;
  axles: ProcessedAxle[];
}

export const RigInfo: React.FC<GadgetProps> = ({ isDemoMode = false, data }) => {
  // --------------------------------------------------------------------------
  // 1. PROCESSAMENTO ESTRITO DOS DADOS (SEM NUMEROS FANTASMA)
  // --------------------------------------------------------------------------
  const parsedRig = useMemo<EditableRigState | null>(() => {
    if (!data) return null;

    // Se os dados vierem do DevControlPanel (SNAPSHOT)
    if ('truckAxles' in (data as any)) {
      const snap = data as EditableRigState;
      if (!snap.truckAxles || snap.truckAxles.length === 0) return null;
      return snap;
    }

    // Se vier da Telemetria (LIVE)
    const tel = data as any;

    if (tel.truckHookPositionZ === undefined || tel.truckHookPositionZ === null) return null;
    if (!tel.truckWheelPositionZ || !Array.isArray(tel.truckWheelPositionZ)) return null;

    // Quantidade de rodas vinda diretamente da telemetria (sem fallbacks numéricos)
    const wheelCount = tel.truckWheelCount ?? tel.truckWheels?.length;
    if (!wheelCount) return null;

    const truckAxles = [];
    for (let i = 0; i < Math.min(wheelCount, tel.truckWheelPositionZ.length); i += 2) {
      const zVal = tel.truckWheelPositionZ[i];
      const rad = Array.isArray(tel.truckWheelRadius) ? tel.truckWheelRadius[i] : tel.truckWheelRadius;
      
      // Lift direto sem wheelOnGround
      const isLifted = Boolean(tel.truckWheelLifted?.[i] || (tel.truckWheels?.[i]?.lift ?? 0) > 0.1);
      const isSteerable = Boolean(tel.truckWheelSteerable?.[i] ?? tel.truckWheels?.[i]?.steerable);
      const isPowered = Boolean(tel.truckWheelPowered?.[i] ?? tel.truckWheels?.[i]?.powered);

      truckAxles.push({
        id: i / 2,
        positionZ: Number(zVal),
        radius: Number(rad),
        lift: isLifted,
        steerable: isSteerable,
        powered: isPowered,
      });
    }

    const rawTrailers = tel.trailers ?? (tel.trailer ? [tel.trailer] : []);
    const trailers = rawTrailers
      .filter((tr: any) => tr.attached !== false)
      .map((tr: any, idx: number) => {
        const trWheelZ: number[] = tr.wheelPositionZ ?? [];
        const count = tr.wheelCount ?? trWheelZ.length;
        const trAxles = [];

        for (let i = 0; i < Math.min(count, trWheelZ.length); i += 2) {
          const rad = Array.isArray(tr.wheelRadius) ? tr.wheelRadius[i] : tr.wheelRadius;
          const isLifted = Boolean(tr.wheelLifted?.[i] || (tr.wheels?.[i]?.lift ?? 0) > 0.1);

          trAxles.push({
            id: i / 2,
            positionZ: Number(trWheelZ[i]),
            radius: Number(rad),
            lift: isLifted,
          });
        }

        return {
          id: `trailer-${idx}`,
          hookPositionZ: tr.hookPositionZ !== undefined ? Number(tr.hookPositionZ) : null,
          worldX: tr.worldX,
          worldY: tr.worldY,
          worldZ: tr.worldZ,
          axles: trAxles,
        };
      });

    return {
      truckHookPositionZ: Number(tel.truckHookPositionZ),
      truckAxles,
      trailers,
    };
  }, [data]);

  // --------------------------------------------------------------------------
  // 2. GEOMETRIA E CÁLCULO DE DISTÂNCIA DE ACOPLAMENTO
  // --------------------------------------------------------------------------
  const geometry = useMemo(() => {
    if (!parsedRig || !parsedRig.truckAxles || parsedRig.truckAxles.length === 0) return null;

    const units: ProcessedUnit[] = [];

    // CAMINHÃO
    const truckAxlesProcessed: ProcessedAxle[] = parsedRig.truckAxles
      .filter((a) => a.positionZ !== null && a.radius !== null)
      .map((a, idx) => ({
        id: `truck-axle-${idx}`,
        globalZ: a.positionZ!,
        positionY: a.lift ? -0.12 : 0,
        radius: a.radius!,
        lifted: a.lift,
        steerable: Boolean(a.steerable),
        powered: Boolean(a.powered),
      }));

    if (truckAxlesProcessed.length === 0) return null;

    const truckMinZ = Math.min(...truckAxlesProcessed.map((a) => a.globalZ)) - 1.0;
    const truckMaxZ = parsedRig.truckHookPositionZ ?? Math.max(...truckAxlesProcessed.map((a) => a.globalZ)) + 0.5;

    units.push({
      type: 'TRUCK',
      label: 'TRUCK',
      minZ: truckMinZ,
      maxZ: truckMaxZ,
      axles: truckAxlesProcessed,
    });

    // REBOQUES COM CÁLCULO DE DISTÂNCIA 3D PARA ACOPLAMENTO MULTI-TRAILER
    let previousTrailerOriginZ = 0;

    parsedRig.trailers.forEach((tr, trIdx) => {
      let trailerGlobalOriginZ = 0;

      if (trIdx === 0) {
        // Primeiro reboque cola no pino de engate da quinta-roda do caminhão
        const hookOffsetZ = tr.hookPositionZ ?? 0;
        trailerGlobalOriginZ = (parsedRig.truckHookPositionZ ?? 0) - hookOffsetZ;
      } else {
        // Reboques secundários (Trailer 1, 2...): Usa a distância entre coordenadas do mundo (worldX,Y,Z) se disponível
        const prevTr = parsedRig.trailers[trIdx - 1] as any;
        const currentTr = tr as any;

        if (
          prevTr?.worldX !== undefined &&
          prevTr?.worldZ !== undefined &&
          currentTr?.worldX !== undefined &&
          currentTr?.worldZ !== undefined
        ) {
          const dx = currentTr.worldX - prevTr.worldX;
          const dy = (currentTr.worldY ?? 0) - (prevTr.worldY ?? 0);
          const dz = currentTr.worldZ - prevTr.worldZ;
          const dist3D = Math.sqrt(dx * dx + dy * dy + dz * dz);

          trailerGlobalOriginZ = previousTrailerOriginZ + dist3D;
        } else {
          // Fallback para dev hub se não houver worldZ: encadeia pelo último eixo + offset do kingpin
          const hookOffsetZ = tr.hookPositionZ ?? 0;
          trailerGlobalOriginZ = previousTrailerOriginZ + 8.521 - hookOffsetZ;
        }
      }

      previousTrailerOriginZ = trailerGlobalOriginZ;

      const trailerAxlesProcessed: ProcessedAxle[] = tr.axles
        .filter((a) => a.positionZ !== null && a.radius !== null)
        .map((a, aIdx) => ({
          id: `tr-${trIdx}-axle-${aIdx}`,
          globalZ: trailerGlobalOriginZ + a.positionZ!,
          positionY: a.lift ? -0.12 : 0,
          radius: a.radius!,
          lifted: a.lift,
          steerable: Boolean(a.steerable),
          powered: Boolean(a.powered),
        }));

      const trMinZ = trailerGlobalOriginZ + (tr.hookPositionZ ?? 0);
      const trMaxZ =
        trailerAxlesProcessed.length > 0
          ? Math.max(...trailerAxlesProcessed.map((a) => a.globalZ)) + 0.8
          : trailerGlobalOriginZ + 6.0;

      units.push({
        type: 'TRAILER',
        label: `TRAILER ${trIdx + 1}`,
        minZ: trMinZ,
        maxZ: trMaxZ,
        axles: trailerAxlesProcessed,
      });
    });

    const globalMinZ = Math.min(...units.map((u) => u.minZ));
    const globalMaxZ = Math.max(...units.map((u) => u.maxZ));
    const totalLengthMeters = Math.max(1, globalMaxZ - globalMinZ);
    const hasAnyLifted = units.some((u) => u.axles.some((a) => a.lifted));

    return {
      units,
      globalMinZ,
      globalMaxZ,
      totalLengthMeters,
      hasAnyLifted,
      trailerCount: parsedRig.trailers.length,
    };
  }, [parsedRig]);

  if (!geometry) {
    return (
      <div className="w-full h-full bg-slate-900/90 border border-slate-800 rounded p-2 flex items-center justify-center font-mono text-[10px] text-amber-500">
        ⚠️ AGUARDANDO DADOS (Carregue um arquivo no Dev Hub ou inicie a telemetria)
      </div>
    );
  }

  // --------------------------------------------------------------------------
  // 3. RENDERIZADOR SVG (360x90px)
  // --------------------------------------------------------------------------
  const SVG_WIDTH = 340;
  const SVG_HEIGHT = 65;
  const PADDING_X = 10;
  const GROUND_Y = 52;

  const pxPerMeter = SVG_WIDTH / geometry.totalLengthMeters;

  const toSvgX = (metersZ: number) => PADDING_X + (metersZ - geometry.globalMinZ) * pxPerMeter;

  const toSvgY = (metersY: number, radiusMeters: number) => {
    const radiusPx = Math.max(3, radiusMeters * pxPerMeter);
    return {
      centerY: GROUND_Y - radiusPx + metersY * pxPerMeter * 2,
      radiusPx,
    };
  };

  return (
    <div className="w-full h-full bg-slate-950/90 border border-slate-800 rounded p-1.5 flex flex-col justify-between select-none relative overflow-hidden backdrop-blur-md font-mono">
      {/* CABEÇALHO */}
      <div className="flex items-center justify-between text-[7.5px] font-bold text-slate-400 px-1 border-b border-slate-800/60 pb-0.5">
        <div className="flex items-center gap-1.5">
          <span className="text-cyan-400 font-black">RIG DIAGRAM</span>
          <span className="text-slate-600">|</span>
          <span className="text-slate-300">
            {geometry.trailerCount === 0
              ? 'SOLO TRUCK'
              : geometry.trailerCount === 1
              ? 'SINGLE TRAILER'
              : `DOUBLE RIG (${geometry.trailerCount} TRAILERS)`}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {geometry.hasAnyLifted && (
            <span className="text-[6.5px] font-black bg-amber-500/20 text-amber-400 border border-amber-500/40 px-1 rounded animate-pulse">
              LIFTED AXLE
            </span>
          )}
          <span className="text-slate-500">{geometry.totalLengthMeters.toFixed(1)}m</span>
        </div>
      </div>

      {/* SVG DESENHO */}
      <div className="w-full flex-1 flex items-center justify-center my-0.5">
        <svg viewBox={`0 0 ${SVG_WIDTH + PADDING_X * 2} ${SVG_HEIGHT}`} className="w-full h-full max-h-[58px]">
          {/* Asfalto */}
          <line
            x1={PADDING_X - 5}
            y1={GROUND_Y}
            x2={SVG_WIDTH + PADDING_X + 5}
            y2={GROUND_Y}
            stroke="#334155"
            strokeWidth="1"
            strokeDasharray="4 2"
          />

          {geometry.units.map((unit, uIdx) => {
            const startX = toSvgX(unit.minZ);
            const endX = toSvgX(unit.maxZ);
            const chassisY = GROUND_Y - 14;

            return (
              <g key={`unit-${uIdx}`}>
                <line
                  x1={startX}
                  y1={chassisY}
                  x2={endX}
                  y2={chassisY}
                  stroke={unit.type === 'TRUCK' ? '#38bdf8' : '#34d399'}
                  strokeWidth="2"
                  strokeLinecap="round"
                />

                {unit.axles.map((axle) => {
                  const cx = toSvgX(axle.globalZ);
                  const { centerY, radiusPx } = toSvgY(axle.positionY, axle.radius);

                  let strokeColor = '#94a3b8';
                  let fillColor = '#0f172a';

                  if (axle.lifted) {
                    strokeColor = '#f59e0b';
                    fillColor = '#451a03';
                  } else if (axle.steerable) {
                    strokeColor = '#38bdf8';
                  } else if (axle.powered) {
                    strokeColor = '#818cf8';
                  }

                  return (
                    <g key={axle.id}>
                      <line
                        x1={cx}
                        y1={chassisY}
                        x2={cx}
                        y2={centerY}
                        stroke={axle.lifted ? '#f59e0b' : '#475569'}
                        strokeWidth="1"
                        strokeDasharray={axle.lifted ? '1 1' : 'none'}
                      />
                      <circle
                        cx={cx}
                        cy={centerY}
                        r={radiusPx}
                        fill={fillColor}
                        stroke={strokeColor}
                        strokeWidth={axle.lifted ? '1.5' : '1.2'}
                      />
                      <circle
                        cx={cx}
                        cy={centerY}
                        r={Math.max(1.2, radiusPx * 0.35)}
                        fill={axle.powered ? strokeColor : '#475569'}
                      />
                    </g>
                  );
                })}
              </g>
            );
          })}
        </svg>
      </div>

      <div className="flex items-center justify-between text-[6.5px] text-slate-500 border-t border-slate-900 pt-0.5">
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-0.5">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 inline-block" /> STEER
          </span>
          <span className="flex items-center gap-0.5">
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 inline-block" /> DRIVE
          </span>
          <span className="flex items-center gap-0.5">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 inline-block" /> LIFT
          </span>
        </div>
        <span>SCALE: AUTO-FIT</span>
      </div>
    </div>
  );
};
