import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
  OffthreadVideo,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';

const FONT_HEAD = `'Oswald', 'Anton', 'Impact', sans-serif`;
const FONT_BODY = `'Montserrat', 'Inter', system-ui, sans-serif`;

const SAT_LAYERS = [
  { z: 3, file: 'tienda_sat/sat_z03.jpg' },
  { z: 6, file: 'tienda_sat/sat_z06.jpg' },
  { z: 9, file: 'tienda_sat/sat_z09.jpg' },
  { z: 12, file: 'tienda_sat/sat_z12.jpg' },
  { z: 15, file: 'tienda_sat/sat_z15.jpg' },
  { z: 17, file: 'tienda_sat/sat_z17.jpg' },
  { z: 18, file: 'tienda_sat/sat_z18.jpg' },
];

/* ── 1. 3D SATELLITE EARTH ZOOM-IN (0–8.2s = frames 0..197 at 24fps) ── */
const SatelliteEarthDive: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Continuous speed-ramp zoom from Space (z=2.3) -> CC Bequito Roof (z=18.3)
  const zoom = interpolate(
    frame,
    [0, 26, 62, 118, 152, 197],
    [2.35, 3.1, 6.2, 13.8, 18.2, 18.45],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.bezier(0.25, 0.1, 0.25, 1),
    }
  );

  // Globe mask opens from 780px planet sphere -> full screen as we enter atmosphere (z: 2.3 -> 5.0)
  const globeRadius = interpolate(zoom, [2.35, 4.4, 5.2], [410, 980, 1600], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const isGlobePhase = zoom < 5.1;

  // 3D aerial tilt kicks in as we descend into Barquisimeto (z: 13.5 -> 18.2)
  const tiltX = interpolate(zoom, [13.5, 17.8], [0, 44], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const rotZ = interpolate(zoom, [3.0, 13.0, 18.0], [-12, -5, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Cloud pass-through opacity during rapid descent (z: 9.5 -> 14.5)
  const cloudOpacity = interpolate(zoom, [9.2, 11.6, 13.2, 14.8], [0, 0.65, 0.55, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const cloudScale = interpolate(zoom, [9.2, 14.8], [0.65, 2.8], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Live Altitude telemetry readout (12,800 km -> 0.12 km)
  const altKm = Math.max(0.12, 12800 * Math.pow(0.495, Math.max(0, zoom - 2.35)));
  const altLabel =
    altKm >= 100
      ? `${Math.round(altKm).toLocaleString('en-US')} KM`
      : altKm >= 1
      ? `${altKm.toFixed(1)} KM`
      : `${Math.round(altKm * 1000)} M`;

  // Location label progression
  const locationLabel =
    zoom < 5.2
      ? 'PLANETA TIERRA'
      : zoom < 8.5
      ? 'VENEZUELA'
      : zoom < 12.2
      ? 'ESTADO LARA'
      : zoom < 15.8
      ? 'BARQUISIMETO'
      : 'CARRERA 19 · ENTRE 28 Y 29';

  // Pin drop at frame 154 (when landing on CC Bequito)
  const pinProgress = spring({
    frame: Math.max(0, frame - 152),
    fps,
    config: { damping: 11, stiffness: 220 },
  });
  const showPin = frame >= 152;

  // Whip-zoom exit into real storefront (last 10 frames: 187..197)
  const exitZoom = interpolate(frame, [186, 197], [1, 2.8], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.in(Easing.cubic),
  });
  const exitBlur = interpolate(frame, [188, 197], [0, 14], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{ backgroundColor: '#03060C', overflow: 'hidden' }}>
      {/* Space starfield */}
      <AbsoluteFill style={{ opacity: isGlobePhase ? 1 : 0 }}>
        {[
          [12, 14], [28, 8], [76, 12], [88, 22], [18, 30], [82, 34],
          [10, 74], [24, 86], [78, 78], [90, 88], [48, 10], [62, 92],
        ].map(([x, y], i) => (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: `${x}%`,
              top: `${y}%`,
              width: i % 3 === 0 ? 4 : 2.5,
              height: i % 3 === 0 ? 4 : 2.5,
              borderRadius: '50%',
              backgroundColor: '#FFFFFF',
              opacity: 0.45 + 0.45 * Math.sin(frame * 0.15 + i * 2),
            }}
          />
        ))}
      </AbsoluteFill>

      {/* 3D Satellite Viewport */}
      <AbsoluteFill
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          perspective: 1200,
          filter: exitBlur > 0.2 ? `blur(${exitBlur}px)` : undefined,
        }}
      >
        <div
          style={{
            width: isGlobePhase ? globeRadius * 2 : 1080,
            height: isGlobePhase ? globeRadius * 2 : 1920,
            borderRadius: isGlobePhase ? '50%' : 0,
            overflow: 'hidden',
            position: 'relative',
            boxShadow: isGlobePhase
              ? '0 0 95px rgba(56, 189, 248, 0.55), 0 0 30px rgba(147, 197, 253, 0.4)'
              : 'none',
            transform: `scale(${exitZoom})`,
          }}
        >
          {/* Multi-layer exact logarithmic Esri World Imagery stack */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transform: `rotateX(${tiltX}deg) rotateZ(${rotZ}deg)`,
              transformStyle: 'preserve-3d',
            }}
          >
            {SAT_LAYERS.map((layer, idx) => {
              const prevZ = idx === 0 ? -10 : SAT_LAYERS[idx - 1].z;
              const nextZ = idx === SAT_LAYERS.length - 1 ? 99 : SAT_LAYERS[idx + 1].z;
              // Keep visible only when within useful zoom range
              if (zoom < prevZ - 0.5 || zoom > nextZ + 1.8) return null;

              const scale = Math.pow(2, zoom - layer.z) * 2.15;
              const fadeIn =
                idx === 0
                  ? 1
                  : interpolate(zoom, [layer.z - 1.4, layer.z - 0.2], [0, 1], {
                      extrapolateLeft: 'clamp',
                      extrapolateRight: 'clamp',
                    });

              return (
                <Img
                  key={layer.z}
                  src={staticFile(layer.file)}
                  style={{
                    position: 'absolute',
                    width: 1024,
                    height: 1024,
                    transform: `scale(${scale})`,
                    opacity: fadeIn,
                    filter: 'contrast(1.08) saturate(1.18)',
                  }}
                />
              );
            })}
          </div>

          {/* Spherical 3D shading overlay during space globe phase */}
          {isGlobePhase && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                borderRadius: '50%',
                background:
                  'radial-gradient(circle at 36% 32%, transparent 45%, rgba(2, 8, 22, 0.72) 88%, rgba(56, 189, 248, 0.35) 100%)',
                pointerEvents: 'none',
              }}
            />
          )}
        </div>
      </AbsoluteFill>

      {/* Atmospheric Cloud Pass-Through */}
      {cloudOpacity > 0.01 && (
        <AbsoluteFill
          style={{
            opacity: cloudOpacity,
            transform: `scale(${cloudScale})`,
            background:
              'radial-gradient(circle at 30% 40%, rgba(255,255,255,0.75) 0%, transparent 42%), radial-gradient(circle at 72% 62%, rgba(255,255,255,0.7) 0%, transparent 45%), radial-gradient(circle at 50% 50%, rgba(255,255,255,0.35) 0%, transparent 55%)',
            filter: 'blur(26px)',
            pointerEvents: 'none',
          }}
        />
      )}

      {/* 3D Radar Pin Drop on CC Bequito Roof */}
      {showPin && (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            transform: 'translate(-50%, -50%)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            zIndex: 20,
          }}
        >
          {/* 3 Pulsing radar rings */}
          {[0, 1, 2].map((r) => {
            const p = ((frame - 152 + r * 10) % 30) / 30;
            return (
              <div
                key={r}
                style={{
                  position: 'absolute',
                  top: 0,
                  width: 50 + p * 260,
                  height: (50 + p * 260) * 0.55,
                  borderRadius: '50%',
                  border: '4px solid #F5C542',
                  opacity: (1 - p) * 0.85,
                  transform: 'translateY(-50%)',
                }}
              />
            );
          })}

          {/* Pin icon dropping from above */}
          <div
            style={{
              transform: `translateY(${interpolate(pinProgress, [0, 1], [-180, -48])}px) scale(${interpolate(pinProgress, [0, 1], [1.4, 1])})`,
              filter: 'drop-shadow(0 16px 26px rgba(0,0,0,0.8))',
            }}
          >
            <svg width={96} height={116} viewBox="0 0 96 116">
              <path
                d="M48 4 C23 4 6 22 6 46 C6 76 48 112 48 112 C48 112 90 76 90 46 C90 22 73 4 48 4 Z"
                fill="#F5C542"
                stroke="#090D14"
                strokeWidth={5}
              />
              <circle cx={48} cy={44} r={18} fill="#090D14" />
              <circle cx={48} cy={44} r={9} fill="#FFFFFF" />
            </svg>
          </div>

          {/* Sleek Apple Maps Glass Location Card */}
          <div
            style={{
              marginTop: -20,
              padding: '18px 34px',
              borderRadius: 22,
              backgroundColor: 'rgba(10, 14, 22, 0.88)',
              border: '2px solid rgba(245, 197, 66, 0.85)',
              boxShadow: '0 20px 50px rgba(0,0,0,0.75)',
              textAlign: 'center',
              opacity: pinProgress,
              transform: `scale(${interpolate(pinProgress, [0, 1], [0.85, 1])})`,
            }}
          >
            <div style={{ fontFamily: FONT_HEAD, fontSize: 42, fontWeight: 900, color: '#F5C542', letterSpacing: 1.5 }}>
              AURORA SPORT · LOCAL 080
            </div>
            <div style={{ fontFamily: FONT_BODY, fontSize: 22, fontWeight: 700, color: '#FFFFFF', marginTop: 4 }}>
              C.C. BEQUITO · CARRERA 19 ENTRE 28 Y 29
            </div>
          </div>
        </div>
      )}

      {/* Minimalist Top Satellite GPS Telemetry HUD */}
      <div
        style={{
          position: 'absolute',
          top: 112,
          left: 56,
          right: 56,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '14px 26px',
          borderRadius: 18,
          backgroundColor: 'rgba(8, 12, 20, 0.72)',
          border: '1.5px solid rgba(255,255,255,0.18)',
          zIndex: 25,
        }}
      >
        <div>
          <div style={{ fontFamily: FONT_BODY, fontSize: 16, fontWeight: 800, color: '#38BDF8', letterSpacing: 2 }}>
            GPS · 10.0664° N, 69.3189° W
          </div>
          <div style={{ fontFamily: FONT_HEAD, fontSize: 30, fontWeight: 900, color: '#FFFFFF', letterSpacing: 1.5, marginTop: 2 }}>
            {locationLabel}
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontFamily: FONT_BODY, fontSize: 15, fontWeight: 700, color: 'rgba(255,255,255,0.65)', letterSpacing: 1.5 }}>
            ALTITUD
          </div>
          <div style={{ fontFamily: FONT_HEAD, fontSize: 30, fontWeight: 900, color: '#F5C542' }}>
            {altLabel}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ── 2. REAL STOREFRONT & HYPERLAPSE WALKTHROUGH ── */
const VideoClipScene: React.FC<{
  src: string;
  startFrom: number;
  playbackRate?: number;
  pillText: string;
  subText?: string;
}> = ({ src, startFrom, playbackRate = 1, pillText, subText }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enterZoom = interpolate(frame, [0, 8], [1.14, 1.02], {
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const pillPop = spring({ frame, fps, config: { damping: 14, stiffness: 220 } });

  return (
    <AbsoluteFill style={{ backgroundColor: '#000', overflow: 'hidden' }}>
      <AbsoluteFill style={{ transform: `scale(${enterZoom})`, filter: 'contrast(1.07) saturate(1.12)' }}>
        <OffthreadVideo
          src={staticFile(src)}
          startFrom={startFrom}
          playbackRate={playbackRate}
          muted
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
      </AbsoluteFill>

      {/* Clean subtle top & bottom gradients */}
      <AbsoluteFill
        style={{
          background:
            'linear-gradient(180deg, rgba(0,0,0,0.52) 0%, transparent 24%, transparent 74%, rgba(0,0,0,0.68) 100%)',
          pointerEvents: 'none',
        }}
      />

      {/* Sleek minimalist Apple-style location pill */}
      <div
        style={{
          position: 'absolute',
          bottom: 195,
          left: 56,
          right: 56,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 10,
          transform: `translateY(${interpolate(pillPop, [0, 1], [30, 0])}px)`,
          opacity: pillPop,
        }}
      >
        <div
          style={{
            padding: '14px 34px',
            borderRadius: 999,
            backgroundColor: 'rgba(10, 14, 22, 0.86)',
            border: '2px solid rgba(245, 197, 66, 0.85)',
            color: '#F5C542',
            fontFamily: FONT_HEAD,
            fontSize: 38,
            fontWeight: 900,
            letterSpacing: 2,
            textTransform: 'uppercase',
            boxShadow: '0 14px 34px rgba(0,0,0,0.6)',
          }}
        >
          {pillText}
        </div>
        {subText && (
          <div
            style={{
              fontFamily: FONT_BODY,
              fontSize: 22,
              fontWeight: 800,
              color: '#FFFFFF',
              letterSpacing: 2,
              textTransform: 'uppercase',
              textShadow: '0 4px 12px rgba(0,0,0,0.9)',
            }}
          >
            {subText}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};

/* ── 3. DYNAMIC PHOTO SHOWCASE BEAT CUT ── */
const PhotoBeatScene: React.FC<{
  src: string;
  tag: string;
  zoomFrom?: number;
  zoomTo?: number;
}> = ({ src, tag, zoomFrom = 1.03, zoomTo = 1.14 }) => {
  const frame = useCurrentFrame();
  const scale = interpolate(frame, [0, 32], [zoomFrom, zoomTo], { extrapolateRight: 'clamp' });
  const flash = interpolate(frame, [0, 5], [0.55, 0], { extrapolateRight: 'clamp' });

  return (
    <AbsoluteFill style={{ backgroundColor: '#000', overflow: 'hidden' }}>
      <Img
        src={staticFile(src)}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          transform: `scale(${scale})`,
          filter: 'contrast(1.08) saturate(1.16)',
        }}
      />
      <AbsoluteFill
        style={{
          background: 'linear-gradient(180deg, transparent 62%, rgba(0,0,0,0.78) 100%)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          bottom: 210,
          left: 0,
          right: 0,
          textAlign: 'center',
          fontFamily: FONT_HEAD,
          fontSize: 54,
          fontWeight: 900,
          color: '#FFFFFF',
          letterSpacing: 2.5,
          textShadow: '0 8px 28px rgba(0,0,0,0.9)',
        }}
      >
        {tag}
      </div>
      {flash > 0.01 && (
        <AbsoluteFill style={{ backgroundColor: '#FFF4C2', opacity: flash, mixBlendMode: 'screen' }} />
      )}
    </AbsoluteFill>
  );
};

/* ── 4. PREMIUM CLOSING CARD ── */
const ClosingCard: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 14, stiffness: 180 } });

  return (
    <AbsoluteFill
      style={{
        background: 'radial-gradient(circle at 50% 40%, #1C2029 0%, #07090E 78%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '0 64px',
        gap: 28,
      }}
    >
      <div
        style={{
          padding: '10px 28px',
          borderRadius: 999,
          border: '2px solid #F5C542',
          color: '#F5C542',
          fontFamily: FONT_BODY,
          fontSize: 22,
          fontWeight: 900,
          letterSpacing: 4,
          opacity: pop,
        }}
      >
        KING OF SPORT · BARQUISIMETO
      </div>

      <div
        style={{
          fontFamily: FONT_HEAD,
          fontSize: 124,
          fontWeight: 900,
          color: '#FFFFFF',
          lineHeight: 0.94,
          textAlign: 'center',
          letterSpacing: 2,
          transform: `scale(${interpolate(pop, [0, 1], [0.88, 1])})`,
          textShadow: '0 12px 44px rgba(245,197,66,0.28)',
        }}
      >
        AURORA <span style={{ color: '#F5C542' }}>SPORT</span>
      </div>

      <div
        style={{
          width: '100%',
          maxWidth: 880,
          padding: '28px 36px',
          borderRadius: 24,
          backgroundColor: 'rgba(255,255,255,0.05)',
          border: '2px solid rgba(245,197,66,0.55)',
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          opacity: pop,
        }}
      >
        <div style={{ fontFamily: FONT_HEAD, fontSize: 42, fontWeight: 900, color: '#F5C542', letterSpacing: 1.5 }}>
          C.C. BEQUITO · LOCAL 080
        </div>
        <div style={{ fontFamily: FONT_BODY, fontSize: 25, fontWeight: 700, color: '#E2E8F0' }}>
          Carrera 19 entre Calles 28 y 29 · Pasillo 7
        </div>
        <div style={{ fontFamily: FONT_BODY, fontSize: 24, fontWeight: 800, color: '#38BDF8', marginTop: 6 }}>
          IG: @aurora.sport20  ·  WS: 0412-967-6560
        </div>
      </div>

      <div
        style={{
          marginTop: 10,
          padding: '16px 46px',
          borderRadius: 999,
          backgroundColor: '#F5C542',
          color: '#07090E',
          fontFamily: FONT_HEAD,
          fontSize: 34,
          fontWeight: 900,
          letterSpacing: 2,
          boxShadow: '0 14px 36px rgba(245,197,66,0.45)',
        }}
      >
        ¡TE ESPERAMOS HOY!
      </div>
    </AbsoluteFill>
  );
};

/* ── FULL 22.0s COMMERCIAL AD (24 fps = 528 frames) ── */
export const AuroraEarthZoomAd: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: '#03060C', overflow: 'hidden' }}>
      {/* Upbeat commercial trap/sport beat (ZERO voice) */}
      <Audio src={staticFile('audio/bgm_trap.mp3')} volume={0.42} loop />

      {/* Satellite dive SFX */}
      <Sequence from={40} durationInFrames={60}>
        <Audio src={staticFile('audio/sfx_whoosh_pro.mp3')} volume={0.65} />
      </Sequence>
      <Sequence from={152} durationInFrames={30}>
        <Audio src={staticFile('audio/sfx_impact.wav')} volume={0.75} />
      </Sequence>
      <Sequence from={188} durationInFrames={24}>
        <Audio src={staticFile('audio/sfx_whoosh_fast.mp3')} volume={0.65} />
      </Sequence>

      {/* 1. 3D Earth Satellite Zoom-In (0.0s – 8.2s) */}
      <Sequence from={0} durationInFrames={197}>
        <SatelliteEarthDive />
      </Sequence>

      {/* 2. Real Exterior Facade C.C.P.E.P. BEQUITO (8.2s – 11.2s) */}
      <Sequence from={197} durationInFrames={72}>
        <VideoClipScene
          src="tienda_sat/fachada.mp4"
          startFrom={12}
          playbackRate={1.15}
          pillText="C.C.P.E.P. BEQUITO"
          subText="CARRERA 19 · ENTRE CALLES 28 Y 29"
        />
      </Sequence>

      {/* 3A. Hyperlapse Entering CC Bequito (11.2s – 13.4s) */}
      <Sequence from={269} durationInFrames={54}>
        <Audio src={staticFile('audio/sfx_whoosh_fast.mp3')} volume={0.45} />
        <VideoClipScene
          src="tienda_sat/recorrido.mp4"
          startFrom={370}
          playbackRate={3.8}
          pillText="ENTRA POR LA 19"
          subText="SIGUE DIRECTO AL PASILLO 7"
        />
      </Sequence>

      {/* 3B. Hyperlapse Turning into Aurora Sport Local 080 (13.4s – 15.8s) */}
      <Sequence from={323} durationInFrames={58}>
        <VideoClipScene
          src="tienda_sat/recorrido.mp4"
          startFrom={930}
          playbackRate={2.5}
          pillText="LOCAL 080 · AURORA SPORT"
          subText="PASILLO 7 · PISO 1"
        />
      </Sequence>

      {/* 4. Real Store Photo Beat Cuts (15.8s – 19.3s) */}
      <Sequence from={381} durationInFrames={28}>
        <Audio src={staticFile('audio/sfx_pop.wav')} volume={0.5} />
        <PhotoBeatScene src="tienda_sat/store_01.jpg" tag="CAMISETAS TOP EUROPEAS" />
      </Sequence>
      <Sequence from={409} durationInFrames={28}>
        <Audio src={staticFile('audio/sfx_pop.wav')} volume={0.5} />
        <PhotoBeatScene src="tienda_sat/store_02.jpg" tag="GORRAS Y ACCESORIOS" zoomFrom={1.12} zoomTo={1.03} />
      </Sequence>
      <Sequence from={437} durationInFrames={28}>
        <Audio src={staticFile('audio/sfx_pop.wav')} volume={0.5} />
        <PhotoBeatScene src="tienda_sat/store_03.jpg" tag="BALONES Y MÁS" />
      </Sequence>

      {/* 5. Premium Commercial Closing Card (19.3s – 22.0s) */}
      <Sequence from={465} durationInFrames={63}>
        <Audio src={staticFile('audio/sfx_impact.wav')} volume={0.6} />
        <ClosingCard />
      </Sequence>
    </AbsoluteFill>
  );
};
