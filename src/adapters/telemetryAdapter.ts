// src/adapters/telemetryAdapter.ts
/**
 * Adaptador Unificado e Contrato de Telemetria ETS2 / ATS (v2.0)
 * Base de Dados Imutável para Gadgets do Overlay
 */

// ============================================================================
// 1. ESTRUTURA DAS RODAS (WheelData)
// ============================================================================
export interface WheelData {
  index: number;
  simulated: boolean;
  powered: boolean;
  liftable: boolean;
  onGround: boolean;
  steerable: boolean;
  substance: number;
  radius: number; // em metros (m)
  positionX: number; // coordenada local (m)
  positionY: number; // coordenada local (m)
  positionZ: number; // coordenada local (m)
  suspDeflection: number; // deflexão da suspensão (m)
  velocity: number; // velocidade angular da roda
  steering: number; // ângulo de esterço (rad/graus)
  rotation: number; // rotação acumulada
  lift: number; // fator de elevação (0.0 a 1.0)
  liftOffset: number; // deslocamento vertical quando elevada (m)
}

// ============================================================================
// 2. ESTRUTURA DOS REBOQUES (TrailerData)
// ============================================================================
export interface TrailerData {
  index: number;
  attached: boolean;

  // Identificação
  id: string;
  brandId: string;
  brand: string;
  name: string;
  bodyType: string;
  chainType: string;
  cargoAcessoryId: string;
  licensePlate: string;
  licensePlateCountry: string;
  licensePlateCountryId: string;

  // Desgaste e dano (fator de 0.0 a 1.0)
  wearChassis: number;
  wearWheels: number;
  wearBody: number;
  cargoDamage: number;

  // Posição do pino de engate (Kingpin em coordenadas locais)
  hookPositionX: number;
  hookPositionY: number;
  hookPositionZ: number;

  // Posição e orientação absoluta (Mundo 3D)
  worldX: number;
  worldY: number;
  worldZ: number;
  rotationX: number;
  rotationY: number;
  rotationZ: number;

  // Velocidades
  linearVelocityX: number;
  linearVelocityY: number;
  linearVelocityZ: number;
  angularVelocityX: number;
  angularVelocityY: number;
  angularVelocityZ: number;

  // Acelerações
  linearAccelerationX: number;
  linearAccelerationY: number;
  linearAccelerationZ: number;
  angularAccelerationX: number;
  angularAccelerationY: number;
  angularAccelerationZ: number;

  // Rodas truncadas do reboque
  wheelCount: number;
  wheels: WheelData[];
}

// ============================================================================
// 3. ESTRUTURA DO CAMINHÃO (TruckData)
// ============================================================================
export interface TruckData {
  // --- Identificação & Licença ---
  id: string;
  brandId: string;
  brand: string;
  name: string;
  licensePlate: string;
  licensePlateCountryId: string;
  licensePlateCountry: string;

  // --- Especificações Fixas / Constantes do Veículo ---
  wheelCount: number;
  engineRpmMax: number;
  gears: number;
  gearsReverse: number;
  retarderStepCount: number;
  selectorCount: number;
  shifterType: string;
  gearDifferential: number;
  gearRatiosForward: number[];
  gearRatiosReverse: number[];

  // Capacidades & Fatores de Alerta
  fuelCapacity: number; // litros
  fuelWarningFactor: number;
  adblueCapacity: number; // litros
  adblueWarningFactor: number;
  airPressureWarningFactor: number;
  airPressureEmergencyFactor: number;
  oilPressureWarningFactor: number;
  waterTemperatureWarningFactor: number;
  batteryVoltageWarningFactor: number;

  // --- Status & Dinâmica em Tempo Real ---
  speed: number; // em metros por segundo (m/s)
  engineRpm: number;
  odometer: number; // em quilômetros (km)
  gear: number;
  gearDashboard: number;
  electricEnabled: boolean;
  engineEnabled: boolean;

  // Controles de Voo / Condução
  cruiseControl: boolean;
  cruiseControlSpeed: number; // m/s
  wipers: boolean;
  parkBrake: boolean;
  motorBrake: boolean;
  retarderBrake: number;
  differentialLock: boolean;
  liftAxle: boolean;
  liftAxleIndicator: boolean;

  // Câmbio Manual / H-Shifter
  shifterSlot: number;
  hshifterPosition: number[];
  hshifterBitmask: number[];
  hshifterResulting: number[];
  shifterToggle: boolean[];

  // Entradas de Controle (Pedais e Volante)
  userSteer: number;
  userThrottle: number;
  userBrake: number;
  userClutch: number;
  gameSteer: number;
  gameThrottle: number;
  gameBrake: number;
  gameClutch: number;

  // Fluidos, Pressões e Sensores
  fuel: number; // litros
  fuelAvgConsumption: number; // L/100km
  fuelRange: number; // km
  fuelWarning: boolean;
  adblue: number; // litros
  adblueWarning: boolean;
  airPressure: number; // psi / bar conforme SDK
  airPressureWarning: boolean;
  airPressureEmergency: boolean;
  brakeTemperature: number; // °C
  oilPressure: number;
  oilTemperature: number; // °C
  oilPressureWarning: boolean;
  waterTemperature: number; // °C
  waterTemperatureWarning: boolean;
  batteryVoltage: number; // Volts (V)
  batteryVoltageWarning: boolean;

  // --- Iluminação & Painel ---
  lightsDashboard: number;
  lightsAuxFront: number; // 0=Off, 1=Dimmed, 2=Full
  lightsAuxRoof: number; // 0=Off, 1=Dimmed, 2=Full
  lightsParking: boolean;
  lightsBeamLow: boolean;
  lightsBeamHigh: boolean;
  lightsBeacon: boolean;
  lightsBrake: boolean;
  lightsReverse: boolean;
  lightsHazard: boolean;
  blinkerLeftActive: boolean;
  blinkerRightActive: boolean;
  blinkerLeftOn: boolean;
  blinkerRightOn: boolean;

  // --- Desgaste (Wear 0.0 a 1.0) ---
  wearEngine: number;
  wearTransmission: number;
  wearCabin: number;
  wearChassis: number;
  wearWheels: number;

  // --- Coordenadas 3D & Anexos Locais ---
  coordinateX: number;
  coordinateY: number;
  coordinateZ: number;
  rotationX: number;
  rotationY: number;
  rotationZ: number;

  hookPositionX: number; // Quinta roda (X)
  hookPositionY: number; // Quinta roda (Y)
  hookPositionZ: number; // Quinta roda (Z)

  headPositionX: number;
  headPositionY: number;
  headPositionZ: number;
  headOffsetX: number;
  headOffsetY: number;
  headOffsetZ: number;
  headOffsetRotationX: number;
  headOffsetRotationY: number;
  headOffsetRotationZ: number;

  cabinPositionX: number;
  cabinPositionY: number;
  cabinPositionZ: number;
  cabinOffsetX: number;
  cabinOffsetY: number;
  cabinOffsetZ: number;
  cabinOffsetRotationX: number;
  cabinOffsetRotationY: number;
  cabinOffsetRotationZ: number;
  cabinAVX: number;
  cabinAVY: number;
  cabinAVZ: number;
  cabinAAX: number;
  cabinAAY: number;
  cabinAAZ: number;

  // Cinemática / Aceleração do Chassi
  accelerationX: number;
  accelerationY: number;
  accelerationZ: number;
  lvAccelerationX: number;
  lvAccelerationY: number;
  lvAccelerationZ: number;
  avAccelerationX: number;
  avAccelerationY: number;
  avAccelerationZ: number;
  aaAccelerationX: number;
  aaAccelerationY: number;
  aaAccelerationZ: number;

  // Rodas do Caminhão truncadas
  wheels: WheelData[];
}

// ============================================================================
// 4. SISTEMA & MOTOR DE TELEMETRIA (SystemData)
// ============================================================================
export interface SystemData {
  serverConnected: boolean;
  game: number; // Identificador do jogo: 1 = ETS2, 2 = ATS, 0 = Desconhecido
  sdkActive: boolean;
  paused: boolean;
  time: number; // milissegundos
  simulatedTime: number; // milissegundos
  renderTime: number; // milissegundos
  multiplayerTimeOffset: number; // milissegundos
  telemetryPluginRevision: number;
  versionMajor: number;
  versionMinor: number;
  telemetryVersionGameMajor: number;
  telemetryVersionGameMinor: number;
  timeAbs: number; // minutos absolutos acumulados no jogo
  scale: number; // proporção de tempo (ex: 19)
  restStop: number; // minutos até o próximo descanso
  maxTrailerCount: number;
  substances: string[];
}

// ============================================================================
// 5. TRABALHO / FRETE CONTRATADO (JobData)
// ============================================================================
export interface JobData {
  onJob: boolean;
  specialJob: boolean;
  jobMarket: string;
  timeAbsDelivery: number; // prazo limite em minutos absolutos do jogo
  plannedDistanceKm: number; // quilômetros
  income: number; // valor monetário
  startingTime: number; // minuto absoluto de início
  finishedTime: number; // minuto absoluto de término

  // Origem e Destino do Frete (IDs e Nomes originais)
  citySrcId: string;
  citySrc: string;
  compSrcId: string;
  compSrc: string;
  cityDstId: string;
  cityDst: string;
  compDstId: string;
  compDst: string;
}

// ============================================================================
// 6. CARGA FÍSICA (CargoData)
// ============================================================================
export interface CargoData {
  id: string;
  name: string;
  mass: number; // quilogramas (kg)
  unitMass: number; // quilogramas (kg)
  unitCount: number;
  isLoaded: boolean;
  damage: number; // fator 0.0 a 1.0
}

// ============================================================================
// 7. NAVEGAÇÃO / ROTA (NavigationData)
// ============================================================================
export interface NavigationData {
  routeDistance: number; // metros (m)
  routeTime: number; // segundos (s)
  speedLimit: number; // metros por segundo (m/s)
}

// ============================================================================
// 8. EVENTOS DA VIAGEM & FRETE
// ============================================================================
export interface FineEvent {
  fineOffence: string;
  fineAmount: number;
}

export interface RefuelPaidEvent {
  refuelAmount: number; // litros
}

export interface TollgateEvent {
  tollgatePayAmount: number;
}

export interface FerryEvent {
  ferrySourceId: string;
  ferrySourceName: string;
  ferryTargetId: string;
  ferryTargetName: string;
  ferryPayAmount: number;
}

export interface TrainEvent {
  trainSourceId: string;
  trainSourceName: string;
  trainTargetId: string;
  trainTargetName: string;
  trainPayAmount: number;
}

export interface CruiseControlEvent {
  cruiseControl: boolean;
  cruiseControlSpeed: number; // m/s
}

export interface AirPressureEmergencyEvent {
  airPressure: number;
  airPressureEmergency: boolean;
  airPressureEmergencyFactor: number;
}

export interface GearChangeEvent {
  gear: number;
  gearDashboard: number;
}

export interface RefuelEvent {
  fuel: number;
  fuelAvgConsumption: number;
  fuelCapacity: number;
  fuelRange: number;
}

export interface RetarderEvent {
  retarderStepCount: number;
  retarderBrake: number;
}

export interface AirPressureWarningEvent {
  airPressure: number;
  airPressureWarning: boolean;
  airPressureWarningFactor: number;
}

export interface FuelWarningEvent {
  fuel: number;
  fuelAvgConsumption: number;
  fuelCapacity: number;
  fuelRange: number;
  fuelWarning: boolean;
  fuelWarningFactor: number;
}

export interface AdBlueWarningEvent {
  adBlue: number;
  adBlueCapacity: number;
  adBlueWarning: boolean;
  adBlueWarningFactor: number;
}

export interface OilPressureWarningEvent {
  oilPressure: number;
  oilPressureWarning: boolean;
  oilPressureWarningFactor: number;
  oilTemperature: number;
}

export interface WaterTemperatureWarningEvent {
  waterTemperature: number;
  waterTemperatureWarning: boolean;
  waterTemperatureWarningFactor: number;
}

export interface BatteryVoltageWarningEvent {
  batteryVoltage: number;
  batteryVoltageWarning: boolean;
  batteryVoltageWarningFactor: number;
}

export type WarningEvent = 
  | AirPressureWarningEvent
  | AdBlueWarningEvent
  | BatteryVoltageWarningEvent
  | FuelWarningEvent
  | OilPressureWarningEvent
  | WaterTemperatureWarningEvent;

export interface JobStartedEvent {
  cargo: string;
  cargoId: string;
  cargoMass: number;
  unitMass: number;
  unitCount: number;
  citySrcId: string;
  citySrc: string;
  compSrcId: string;
  compSrc: string;
  cityDstId: string;
  cityDst: string;
  compDstId: string;
  compDst: string;
  jobIncome: number;
  jobMarket: string;
  specialJob: boolean;
  jobStartingTime: number;
  plannedDistanceKm: number;
  timeAbsDelivery: number;
}

export interface JobDeliveredEvent {
  cargo: string;
  cargoId: string;
  cargoMass: number;
  unitMass: number;
  unitCount: number;
  citySrcId: string;
  citySrc: string;
  compSrcId: string;
  compSrc: string;
  cityDstId: string;
  cityDst: string;
  compDstId: string;
  compDst: string;
  specialJob: boolean;
  jobMarket: string;
  plannedDistanceKm: number;
  timeAbsDelivery: number;
  jobStartingTime: number;
  jobFinishedTime: number;
  jobDeliveredAutoparkUsed: boolean;
  jobDeliveredAutoloadUsed: boolean;
  jobDeliveredCargoDamage: number;
  jobDeliveredDeliveryTime: number;
  jobDeliveredDistanceKm: number;
  jobDeliveredEarnedXp: number;
  jobDeliveredRevenue: number;
}

export interface JobCancelledEvent {
  cargo: string;
  cargoId: string;
  cargoMass: number;
  unitMass: number;
  unitCount: number;
  citySrcId: string;
  citySrc: string;
  compSrcId: string;
  compSrc: string;
  cityDstId: string;
  cityDst: string;
  compDstId: string;
  compDst: string;
  specialJob: boolean;
  jobMarket: string;
  plannedDistanceKm: number;
  jobCancelledPenalty: number;
  jobStartingTime: number;
}

// ============================================================================
// 9. CONTRATO GLOBAL NORMALIZADO
// ============================================================================
export interface NormalizedTelemetryData {
  system: SystemData;
  truck: TruckData;
  trailers: TrailerData[];
  job: JobData;
  cargo: CargoData;
  navigation: NavigationData;
}

// ============================================================================
// 10. FUNÇÃO ADAPTADORA (PARSER DA TELEMETRIA BRUTA)
// ============================================================================
export const adaptTelemetryData = (raw: any): NormalizedTelemetryData => {
  if (!raw) return createEmptyTelemetryData();

  const src = raw.current || raw;

  // 1. Processamento das Rodas do Caminhão (Truncado)
  const truckWheelCount = Number(src.truckWheelCount ?? src.truckWheels?.length ?? 0);
  const truckWheels: WheelData[] = [];
  for (let i = 0; i < truckWheelCount; i++) {
    truckWheels.push({
      index: i,
      simulated: Boolean(src.truckWheelSimulated?.[i] ?? true),
      powered: Boolean(src.truckWheelPowered?.[i] ?? false),
      liftable: Boolean(src.truckWheelLiftable?.[i] ?? false),
      onGround: Boolean(src.truckWheelOnGround?.[i] ?? true),
      steerable: Boolean(src.truckWheelSteerable?.[i] ?? false),
      substance: Number(src.truckWheelSubstance?.[i] ?? 0),
      radius: Number(src.truckWheelRadius?.[i] ?? 0),
      positionX: Number(src.truckWheelPositionX?.[i] ?? 0),
      positionY: Number(src.truckWheelPositionY?.[i] ?? 0),
      positionZ: Number(src.truckWheelPositionZ?.[i] ?? 0),
      suspDeflection: Number(src.truckWheelSuspDeflection?.[i] ?? 0),
      velocity: Number(src.truckWheelVelocity?.[i] ?? 0),
      steering: Number(src.truckWheelSteering?.[i] ?? 0),
      rotation: Number(src.truckWheelRotation?.[i] ?? 0),
      lift: Number(src.truckWheelLift?.[i] ?? 0),
      liftOffset: Number(src.truckWheelLiftOffset?.[i] ?? 0),
    });
  }

  // 2. Processamento dos Reboques (Filtrado por engatados)
  const rawTrailers: any[] = Array.isArray(src.trailers) ? src.trailers : [];
  const trailers: TrailerData[] = rawTrailers
    .filter((t) => t.attached !== false)
    .map((t: any, idx: number) => {
      const trWheelCount = Number(t.wheelCount ?? t.wheelPositionZ?.length ?? 0);
      const trWheels: WheelData[] = [];

      for (let i = 0; i < trWheelCount; i++) {
        trWheels.push({
          index: i,
          simulated: Boolean(t.wheelSimulated?.[i] ?? true),
          powered: Boolean(t.wheelPowered?.[i] ?? false),
          liftable: Boolean(t.wheelLiftable?.[i] ?? false),
          onGround: Boolean(t.wheelOnGround?.[i] ?? true),
          steerable: Boolean(t.wheelSteerable?.[i] ?? false),
          substance: Number(t.wheelSubstance?.[i] ?? 0),
          radius: Number(t.wheelRadius?.[i] ?? 0),
          positionX: Number(t.wheelPositionX?.[i] ?? 0),
          positionY: Number(t.wheelPositionY?.[i] ?? 0),
          positionZ: Number(t.wheelPositionZ?.[i] ?? 0),
          suspDeflection: Number(t.wheelSuspDeflection?.[i] ?? 0),
          velocity: Number(t.wheelVelocity?.[i] ?? 0),
          steering: Number(t.wheelSteering?.[i] ?? 0),
          rotation: Number(t.wheelRotation?.[i] ?? 0),
          lift: Number(t.wheelLift?.[i] ?? 0),
          liftOffset: Number(t.wheelLiftOffset?.[i] ?? 0),
        });
      }

      return {
        index: idx,
        attached: true,
        id: String(t.id ?? ''),
        brandId: String(t.brandId ?? ''),
        brand: String(t.brand ?? ''),
        name: String(t.name ?? ''),
        bodyType: String(t.bodyType ?? ''),
        chainType: String(t.chainType ?? ''),
        cargoAcessoryId: String(t.cargoAcessoryId ?? ''),
        licensePlate: String(t.licensePlate ?? ''),
        licensePlateCountry: String(t.licensePlateCountry ?? ''),
        licensePlateCountryId: String(t.licensePlateCountryId ?? ''),
        wearChassis: Number(t.wearChassis ?? 0),
        wearWheels: Number(t.wearWheels ?? 0),
        wearBody: Number(t.wearBody ?? 0),
        cargoDamage: Number(t.cargoDamage ?? 0),
        hookPositionX: Number(t.hookPositionX ?? 0),
        hookPositionY: Number(t.hookPositionY ?? 0),
        hookPositionZ: Number(t.hookPositionZ ?? 0),
        worldX: Number(t.worldX ?? 0),
        worldY: Number(t.worldY ?? 0),
        worldZ: Number(t.worldZ ?? 0),
        rotationX: Number(t.rotationX ?? 0),
        rotationY: Number(t.rotationY ?? 0),
        rotationZ: Number(t.rotationZ ?? 0),
        linearVelocityX: Number(t.linearVelocityX ?? 0),
        linearVelocityY: Number(t.linearVelocityY ?? 0),
        linearVelocityZ: Number(t.linearVelocityZ ?? 0),
        angularVelocityX: Number(t.angularVelocityX ?? 0),
        angularVelocityY: Number(t.angularVelocityY ?? 0),
        angularVelocityZ: Number(t.angularVelocityZ ?? 0),
        linearAccelerationX: Number(t.linearAccelerationX ?? 0),
        linearAccelerationY: Number(t.linearAccelerationY ?? 0),
        linearAccelerationZ: Number(t.linearAccelerationZ ?? 0),
        angularAccelerationX: Number(t.angularAccelerationX ?? 0),
        angularAccelerationY: Number(t.angularAccelerationY ?? 0),
        angularAccelerationZ: Number(t.angularAccelerationZ ?? 0),
        wheelCount: trWheelCount,
        wheels: trWheels,
      };
    });

  return {
    system: {
      serverConnected: true,
      game: Number(src.game ?? 0),
      sdkActive: Boolean(src.sdkActive),
      paused: Boolean(src.paused),
      time: Number(src.time ?? 0),
      simulatedTime: Number(src.simulatedTime ?? 0),
      renderTime: Number(src.renderTime ?? 0),
      multiplayerTimeOffset: Number(src.multiplayerTimeOffset ?? 0),
      telemetryPluginRevision: Number(src.telemetryPluginRevision ?? 0),
      versionMajor: Number(src.versionMajor ?? 0),
      versionMinor: Number(src.versionMinor ?? 0),
      telemetryVersionGameMajor: Number(src.telemetryVersionGameMajor ?? 0),
      telemetryVersionGameMinor: Number(src.telemetryVersionGameMinor ?? 0),
      timeAbs: Number(src.timeAbs ?? 0),
      scale: Number(src.scale ?? 19),
      restStop: Number(src.restStop ?? 0),
      maxTrailerCount: Number(src.maxTrailerCount ?? 10),
      substances: Array.isArray(src.substances) ? src.substances : [],
    },
    truck: {
      id: String(src.truckId ?? ''),
      brandId: String(src.truckBrandId ?? ''),
      brand: String(src.truckBrand ?? ''),
      name: String(src.truckName ?? ''),
      licensePlate: String(src.truckLicensePlate ?? ''),
      licensePlateCountryId: String(src.truckLicensePlateCountryId ?? ''),
      licensePlateCountry: String(src.truckLicensePlateCountry ?? ''),
      wheelCount: truckWheelCount,
      engineRpmMax: Number(src.engineRpmMax ?? 0),
      gears: Number(src.gears ?? 0),
      gearsReverse: Number(src.gearsReverse ?? 0),
      retarderStepCount: Number(src.retarderStepCount ?? 0),
      selectorCount: Number(src.selectorCount ?? 0),
      shifterType: String(src.shifterType ?? ''),
      gearDifferential: Number(src.gearDifferential ?? 0),
      gearRatiosForward: Array.isArray(src.gearRatiosForward) ? src.gearRatiosForward : [],
      gearRatiosReverse: Array.isArray(src.gearRatiosReverse) ? src.gearRatiosReverse : [],
      fuelCapacity: Number(src.fuelCapacity ?? 0),
      fuelWarningFactor: Number(src.fuelWarningFactor ?? 0),
      adblueCapacity: Number(src.adblueCapacity ?? 0),
      adblueWarningFactor: Number(src.adblueWarningFactor ?? 0),
      airPressureWarningFactor: Number(src.airPressureWarningFactor ?? 0),
      airPressureEmergencyFactor: Number(src.airPressureEmergencyFactor ?? 0),
      oilPressureWarningFactor: Number(src.oilPressureWarningFactor ?? 0),
      waterTemperatureWarningFactor: Number(src.waterTemperatureWarningFactor ?? 0),
      batteryVoltageWarningFactor: Number(src.batteryVoltageWarningFactor ?? 0),
      speed: Number(src.speed ?? 0),
      engineRpm: Number(src.engineRpm ?? 0),
      odometer: Number(src.truckOdometer ?? 0),
      gear: Number(src.gear ?? 0),
      gearDashboard: Number(src.gearDashboard ?? 0),
      electricEnabled: Boolean(src.electricEnabled),
      engineEnabled: Boolean(src.engineEnabled),
      cruiseControl: Boolean(src.cruiseControl),
      cruiseControlSpeed: Number(src.cruiseControlSpeed ?? 0),
      wipers: Boolean(src.wipers),
      parkBrake: Boolean(src.parkBrake),
      motorBrake: Boolean(src.motorBrake),
      retarderBrake: Number(src.retarderBrake ?? 0),
      differentialLock: Boolean(src.differentialLock),
      liftAxle: Boolean(src.liftAxle),
      liftAxleIndicator: Boolean(src.liftAxleIndicator),
      shifterSlot: Number(src.shifterSlot ?? 0),
      hshifterPosition: Array.isArray(src.hshifterPosition) ? src.hshifterPosition : [],
      hshifterBitmask: Array.isArray(src.hshifterBitmask) ? src.hshifterBitmask : [],
      hshifterResulting: Array.isArray(src.hshifterResulting) ? src.hshifterResulting : [],
      shifterToggle: Array.isArray(src.shifterToggle) ? src.shifterToggle : [],
      userSteer: Number(src.userSteer ?? 0),
      userThrottle: Number(src.userThrottle ?? 0),
      userBrake: Number(src.userBrake ?? 0),
      userClutch: Number(src.userClutch ?? 0),
      gameSteer: Number(src.gameSteer ?? 0),
      gameThrottle: Number(src.gameThrottle ?? 0),
      gameBrake: Number(src.gameBrake ?? 0),
      gameClutch: Number(src.gameClutch ?? 0),
      fuel: Number(src.fuel ?? 0),
      fuelAvgConsumption: Number(src.fuelAvgConsumption ?? 0),
      fuelRange: Number(src.fuelRange ?? 0),
      fuelWarning: Boolean(src.fuelWarning),
      adblue: Number(src.adblue ?? 0),
      adblueWarning: Boolean(src.adblueWarning),
      airPressure: Number(src.airPressure ?? 0),
      airPressureWarning: Boolean(src.airPressureWarning),
      airPressureEmergency: Boolean(src.airPressureEmergency),
      brakeTemperature: Number(src.brakeTemperature ?? 0),
      oilPressure: Number(src.oilPressure ?? 0),
      oilTemperature: Number(src.oilTemperature ?? 0),
      oilPressureWarning: Boolean(src.oilPressureWarning),
      waterTemperature: Number(src.waterTemperature ?? 0),
      waterTemperatureWarning: Boolean(src.waterTemperatureWarning),
      batteryVoltage: Number(src.batteryVoltage ?? 0),
      batteryVoltageWarning: Boolean(src.batteryVoltageWarning),
      lightsDashboard: Number(src.lightsDashboard ?? 0),
      lightsAuxFront: Number(src.lightsAuxFront ?? 0),
      lightsAuxRoof: Number(src.lightsAuxRoof ?? 0),
      lightsParking: Boolean(src.lightsParking),
      lightsBeamLow: Boolean(src.lightsBeamLow),
      lightsBeamHigh: Boolean(src.lightsBeamHigh),
      lightsBeacon: Boolean(src.lightsBeacon),
      lightsBrake: Boolean(src.lightsBrake),
      lightsReverse: Boolean(src.lightsReverse),
      lightsHazard: Boolean(src.lightsHazard),
      blinkerLeftActive: Boolean(src.blinkerLeftActive),
      blinkerRightActive: Boolean(src.blinkerRightActive),
      blinkerLeftOn: Boolean(src.blinkerLeftOn),
      blinkerRightOn: Boolean(src.blinkerRightOn),
      wearEngine: Number(src.wearEngine ?? 0),
      wearTransmission: Number(src.wearTransmission ?? 0),
      wearCabin: Number(src.wearCabin ?? 0),
      wearChassis: Number(src.wearChassis ?? 0),
      wearWheels: Number(src.wearWheels ?? 0),
      coordinateX: Number(src.coordinateX ?? 0),
      coordinateY: Number(src.coordinateY ?? 0),
      coordinateZ: Number(src.coordinateZ ?? 0),
      rotationX: Number(src.rotationX ?? 0),
      rotationY: Number(src.rotationY ?? 0),
      rotationZ: Number(src.rotationZ ?? 0),
      hookPositionX: Number(src.truckHookPositionX ?? 0),
      hookPositionY: Number(src.truckHookPositionY ?? 0),
      hookPositionZ: Number(src.truckHookPositionZ ?? 0),
      headPositionX: Number(src.headPositionX ?? 0),
      headPositionY: Number(src.headPositionY ?? 0),
      headPositionZ: Number(src.headPositionZ ?? 0),
      headOffsetX: Number(src.headOffsetX ?? 0),
      headOffsetY: Number(src.headOffsetY ?? 0),
      headOffsetZ: Number(src.headOffsetZ ?? 0),
      headOffsetRotationX: Number(src.headOffsetrotationX ?? 0),
      headOffsetRotationY: Number(src.headOffsetrotationY ?? 0),
      headOffsetRotationZ: Number(src.headOffsetrotationZ ?? 0),
      cabinPositionX: Number(src.cabinPositionX ?? 0),
      cabinPositionY: Number(src.cabinPositionY ?? 0),
      cabinPositionZ: Number(src.cabinPositionZ ?? 0),
      cabinOffsetX: Number(src.cabinOffsetX ?? 0),
      cabinOffsetY: Number(src.cabinOffsetY ?? 0),
      cabinOffsetZ: Number(src.cabinOffsetZ ?? 0),
      cabinOffsetRotationX: Number(src.cabinOffsetrotationX ?? 0),
      cabinOffsetRotationY: Number(src.cabinOffsetrotationY ?? 0),
      cabinOffsetRotationZ: Number(src.cabinOffsetrotationZ ?? 0),
      cabinAVX: Number(src.cabinAVX ?? 0),
      cabinAVY: Number(src.cabinAVY ?? 0),
      cabinAVZ: Number(src.cabinAVZ ?? 0),
      cabinAAX: Number(src.cabinAAX ?? 0),
      cabinAAY: Number(src.cabinAAY ?? 0),
      cabinAAZ: Number(src.cabinAAZ ?? 0),
      accelerationX: Number(src.accelerationX ?? 0),
      accelerationY: Number(src.accelerationY ?? 0),
      accelerationZ: Number(src.accelerationZ ?? 0),
      lvAccelerationX: Number(src.lvAccelerationX ?? 0),
      lvAccelerationY: Number(src.lvAccelerationY ?? 0),
      lvAccelerationZ: Number(src.lvAccelerationZ ?? 0),
      avAccelerationX: Number(src.avAccelerationX ?? 0),
      avAccelerationY: Number(src.avAccelerationY ?? 0),
      avAccelerationZ: Number(src.avAccelerationZ ?? 0),
      aaAccelerationX: Number(src.aaAccelerationX ?? 0),
      aaAccelerationY: Number(src.aaAccelerationY ?? 0),
      aaAccelerationZ: Number(src.aaAccelerationZ ?? 0),
      wheels: truckWheels,
    },
    trailers,
    job: {
      onJob: Boolean(src.onJob),
      specialJob: Boolean(src.specialJob),
      jobMarket: String(src.jobMarket ?? ''),
      timeAbsDelivery: Number(src.timeAbsDelivery ?? 0),
      plannedDistanceKm: Number(src.plannedDistanceKm ?? 0),
      income: Number(src.jobIncome ?? 0),
      startingTime: Number(src.jobStartingTime ?? 0),
      finishedTime: Number(src.jobFinishedTime ?? 0),
      citySrcId: String(src.citySrcId ?? ''),
      citySrc: String(src.citySrc ?? ''),
      compSrcId: String(src.compSrcId ?? ''),
      compSrc: String(src.compSrc ?? ''),
      cityDstId: String(src.cityDstId ?? ''),
      cityDst: String(src.cityDst ?? ''),
      compDstId: String(src.compDstId ?? ''),
      compDst: String(src.compDst ?? ''),
    },
    cargo: {
      id: String(src.cargoId ?? ''),
      name: String(src.cargo ?? ''),
      mass: Number(src.cargoMass ?? 0),
      unitMass: Number(src.unitMass ?? 0),
      unitCount: Number(src.unitCount ?? 0),
      isLoaded: Boolean(src.isCargoLoaded),
      damage: Number(src.cargoDamage ?? 0),
    },
    navigation: {
      routeDistance: Number(src.routeDistance ?? 0),
      routeTime: Number(src.routeTime ?? 0),
      speedLimit: Number(src.speedLimit ?? 0),
    },
  };
};

// ============================================================================
// 11. ESTADO INICIAL / VAZIO SEGURO
// ============================================================================
export function createEmptyTelemetryData(): NormalizedTelemetryData {
  return {
    system: {
      serverConnected: true,
      game: 0,
      sdkActive: false,
      paused: false,
      time: 0,
      simulatedTime: 0,
      renderTime: 0,
      multiplayerTimeOffset: 0,
      telemetryPluginRevision: 0,
      versionMajor: 0,
      versionMinor: 0,
      telemetryVersionGameMajor: 0,
      telemetryVersionGameMinor: 0,
      timeAbs: 0,
      scale: 19,
      restStop: 0,
      maxTrailerCount: 10,
      substances: [],
    },
    truck: {
      id: '',
      brandId: '',
      brand: '',
      name: '',
      licensePlate: '',
      licensePlateCountryId: '',
      licensePlateCountry: '',
      wheelCount: 0,
      engineRpmMax: 0,
      gears: 0,
      gearsReverse: 0,
      retarderStepCount: 0,
      selectorCount: 0,
      shifterType: '',
      gearDifferential: 0,
      gearRatiosForward: [],
      gearRatiosReverse: [],
      fuelCapacity: 0,
      fuelWarningFactor: 0,
      adblueCapacity: 0,
      adblueWarningFactor: 0,
      airPressureWarningFactor: 0,
      airPressureEmergencyFactor: 0,
      oilPressureWarningFactor: 0,
      waterTemperatureWarningFactor: 0,
      batteryVoltageWarningFactor: 0,
      speed: 0,
      engineRpm: 0,
      odometer: 0,
      gear: 0,
      gearDashboard: 0,
      electricEnabled: false,
      engineEnabled: false,
      cruiseControl: false,
      cruiseControlSpeed: 0,
      wipers: false,
      parkBrake: false,
      motorBrake: false,
      retarderBrake: 0,
      differentialLock: false,
      liftAxle: false,
      liftAxleIndicator: false,
      shifterSlot: 0,
      hshifterPosition: [],
      hshifterBitmask: [],
      hshifterResulting: [],
      shifterToggle: [],
      userSteer: 0,
      userThrottle: 0,
      userBrake: 0,
      userClutch: 0,
      gameSteer: 0,
      gameThrottle: 0,
      gameBrake: 0,
      gameClutch: 0,
      fuel: 0,
      fuelAvgConsumption: 0,
      fuelRange: 0,
      fuelWarning: false,
      adblue: 0,
      adblueWarning: false,
      airPressure: 0,
      airPressureWarning: false,
      airPressureEmergency: false,
      brakeTemperature: 0,
      oilPressure: 0,
      oilTemperature: 0,
      oilPressureWarning: false,
      waterTemperature: 0,
      waterTemperatureWarning: false,
      batteryVoltage: 0,
      batteryVoltageWarning: false,
      lightsDashboard: 0,
      lightsAuxFront: 0,
      lightsAuxRoof: 0,
      lightsParking: false,
      lightsBeamLow: false,
      lightsBeamHigh: false,
      lightsBeacon: false,
      lightsBrake: false,
      lightsReverse: false,
      lightsHazard: false,
      blinkerLeftActive: false,
      blinkerRightActive: false,
      blinkerLeftOn: false,
      blinkerRightOn: false,
      wearEngine: 0,
      wearTransmission: 0,
      wearCabin: 0,
      wearChassis: 0,
      wearWheels: 0,
      coordinateX: 0,
      coordinateY: 0,
      coordinateZ: 0,
      rotationX: 0,
      rotationY: 0,
      rotationZ: 0,
      hookPositionX: 0,
      hookPositionY: 0,
      hookPositionZ: 0,
      headPositionX: 0,
      headPositionY: 0,
      headPositionZ: 0,
      headOffsetX: 0,
      headOffsetY: 0,
      headOffsetZ: 0,
      headOffsetRotationX: 0,
      headOffsetRotationY: 0,
      headOffsetRotationZ: 0,
      cabinPositionX: 0,
      cabinPositionY: 0,
      cabinPositionZ: 0,
      cabinOffsetX: 0,
      cabinOffsetY: 0,
      cabinOffsetZ: 0,
      cabinOffsetRotationX: 0,
      cabinOffsetRotationY: 0,
      cabinOffsetRotationZ: 0,
      cabinAVX: 0,
      cabinAVY: 0,
      cabinAVZ: 0,
      cabinAAX: 0,
      cabinAAY: 0,
      cabinAAZ: 0,
      accelerationX: 0,
      accelerationY: 0,
      accelerationZ: 0,
      lvAccelerationX: 0,
      lvAccelerationY: 0,
      lvAccelerationZ: 0,
      avAccelerationX: 0,
      avAccelerationY: 0,
      avAccelerationZ: 0,
      aaAccelerationX: 0,
      aaAccelerationY: 0,
      aaAccelerationZ: 0,
      wheels: [],
    },
    trailers: [],
    job: {
      onJob: false,
      specialJob: false,
      jobMarket: '',
      timeAbsDelivery: 0,
      plannedDistanceKm: 0,
      income: 0,
      startingTime: 0,
      finishedTime: 0,
      citySrcId: '',
      citySrc: '',
      compSrcId: '',
      compSrc: '',
      cityDstId: '',
      cityDst: '',
      compDstId: '',
      compDst: '',
    },
    cargo: {
      id: '',
      name: '',
      mass: 0,
      unitMass: 0,
      unitCount: 0,
      isLoaded: false,
      damage: 0,
    },
    navigation: {
      routeDistance: 0,
      routeTime: 0,
      speedLimit: 0,
    },
  };
}
