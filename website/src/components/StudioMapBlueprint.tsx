import React from 'react';
import type { StudioMode } from '../lib/outboundTracker';

export type StudioMapNodeId =
  | 'acoustic'
  | 'piano'
  | 'pedal'
  | 'interface'
  | 'monitors'
  | 'cables'
  | 'earmaster'
  | 'software';

export type StudioLanguage = 'en' | 'de' | 'fr' | 'es' | 'it';

interface StudioMapBlueprintProps {
  mode: StudioMode;
  selectedNode: StudioMapNodeId;
  onSelectNode: (nodeId: StudioMapNodeId) => void;
  language: StudioLanguage;
}

const NODE_LABELS: Record<StudioLanguage, Record<StudioMapNodeId, { title: string; subtitle: string }>> = {
  en: {
    acoustic: { title: 'Acoustic Piano', subtitle: 'Classifieds Hack' },
    piano: { title: 'Digital Piano', subtitle: 'Casio AP-470 -> PX-870' },
    pedal: { title: 'Sustain Pedal', subtitle: 'M-Audio SP-2' },
    interface: { title: 'Audio Interface', subtitle: 'Scarlett 2i2 4th Gen' },
    monitors: { title: 'Studio Monitors', subtitle: 'PreSonus Eris E5' },
    cables: { title: 'TRS Cables', subtitle: 'Hosa CSS-202' },
    earmaster: { title: 'EarMaster', subtitle: 'Ear Training' },
    software: { title: 'Software & VSTs', subtitle: 'MuseScore • DAW • Keysight' },
  },
  de: {
    acoustic: { title: 'Akustik-Klavier', subtitle: 'Kleinanzeigen-Tipp' },
    piano: { title: 'Digitalpiano', subtitle: 'Casio AP-470 -> PX-870' },
    pedal: { title: 'Sustain-Pedal', subtitle: 'M-Audio SP-2' },
    interface: { title: 'Audio-Interface', subtitle: 'Scarlett 2i2 4. Gen.' },
    monitors: { title: 'Studiomonitore', subtitle: 'PreSonus Eris E5' },
    cables: { title: 'TRS-Kabel', subtitle: 'Hosa CSS-202' },
    earmaster: { title: 'EarMaster', subtitle: 'Gehörbildung' },
    software: { title: 'Software & VSTs', subtitle: 'MuseScore • DAW • Keysight' },
  },
  fr: {
    acoustic: { title: 'Piano acoustique', subtitle: 'Astuce Leboncoin' },
    piano: { title: 'Piano numérique', subtitle: 'Casio AP-470 -> PX-870' },
    pedal: { title: 'Pédale sustain', subtitle: 'M-Audio SP-2' },
    interface: { title: 'Interface audio', subtitle: 'Scarlett 2i2 4e gén.' },
    monitors: { title: 'Enceintes studio', subtitle: 'PreSonus Eris E5' },
    cables: { title: 'Câbles TRS', subtitle: 'Hosa CSS-202' },
    earmaster: { title: 'EarMaster', subtitle: 'Oreille musicale' },
    software: { title: 'Logiciels & VST', subtitle: 'MuseScore • DAW • Keysight' },
  },
  es: {
    acoustic: { title: 'Piano acústico', subtitle: 'Truco Wallapop' },
    piano: { title: 'Piano digital', subtitle: 'Casio AP-470 -> PX-870' },
    pedal: { title: 'Pedal sustain', subtitle: 'M-Audio SP-2' },
    interface: { title: 'Interfaz audio', subtitle: 'Scarlett 2i2 4.ª gen.' },
    monitors: { title: 'Monitores estudio', subtitle: 'PreSonus Eris E5' },
    cables: { title: 'Cables TRS', subtitle: 'Hosa CSS-202' },
    earmaster: { title: 'EarMaster', subtitle: 'Oído musical' },
    software: { title: 'Software y VSTs', subtitle: 'MuseScore • DAW • Keysight' },
  },
  it: {
    acoustic: { title: 'Piano acustico', subtitle: 'Trucco Subito' },
    piano: { title: 'Piano digitale', subtitle: 'Casio AP-470 -> PX-870' },
    pedal: { title: 'Pedale sustain', subtitle: 'M-Audio SP-2' },
    interface: { title: 'Interfaccia audio', subtitle: 'Scarlett 2i2 4ª gen.' },
    monitors: { title: 'Monitor studio', subtitle: 'PreSonus Eris E5' },
    cables: { title: 'Cavi TRS', subtitle: 'Hosa CSS-202' },
    earmaster: { title: 'EarMaster', subtitle: 'Ear Training' },
    software: { title: 'Software e VST', subtitle: 'MuseScore • DAW • Keysight' },
  },
};

const MIDI_CONTROLLER_TITLE: Record<StudioLanguage, string> = {
  en: 'MIDI Controller (88)',
  de: 'MIDI-Keyboard (88)',
  fr: 'Clavier MIDI (88)',
  es: 'Teclado MIDI (88)',
  it: 'Tastiera MIDI (88)',
};

const OPTIONAL_TEXT: Record<StudioLanguage, string> = {
  en: 'Optional',
  de: 'Optional',
  fr: 'Optionnel',
  es: 'Opcional',
  it: 'Opzionale',
};

const MAP_ARIA_LABEL: Record<StudioLanguage, string> = {
  en: 'Interactive Studio Room Blueprint',
  de: 'Interaktive Studio-Raum-Map',
  fr: 'Plan interactif du studio',
  es: 'Mapa interactivo del estudio',
  it: 'Mappa interattiva dello studio',
};

export default function StudioMapBlueprint({
  mode,
  selectedNode,
  onSelectNode,
  language,
}: StudioMapBlueprintProps) {
  const lang: StudioLanguage = NODE_LABELS[language] ? language : 'en';

  const labels = {
    ...NODE_LABELS[lang],
    piano:
      mode === 'budget_midi'
        ? {
            title: MIDI_CONTROLLER_TITLE[lang],
            subtitle: 'Keystation 88 MK3',
          }
        : NODE_LABELS[lang].piano,
  };

  const isHighlighted = (nodeId: StudioMapNodeId) => selectedNode === nodeId;

  const trsActive =
    selectedNode === 'cables' || selectedNode === 'interface' || selectedNode === 'monitors';
  const midiActive =
    selectedNode === 'piano' ||
    selectedNode === 'earmaster' ||
    selectedNode === 'software' ||
    selectedNode === 'interface';
  const pedalActive = selectedNode === 'pedal' || selectedNode === 'piano';

  const strokeFor = (nodeId: StudioMapNodeId) =>
    isHighlighted(nodeId) ? '#00f5ff' : 'rgba(255,255,255,0.22)';
  const fillFor = (nodeId: StudioMapNodeId) =>
    isHighlighted(nodeId) ? 'rgba(0, 245, 255, 0.11)' : 'rgba(13, 18, 28, 0.90)';
  const dimOpacity = (nodeId: StudioMapNodeId) => (isHighlighted(nodeId) ? 1 : 0.84);

  const handleKeyActivate = (nodeId: StudioMapNodeId) => (e: React.KeyboardEvent<SVGGElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelectNode(nodeId);
    }
  };

  // Prevent Chromium from briefly flashing a white SVG focus outline on pointer click
  const preventFocusFlash = (e: React.MouseEvent<SVGGElement>) => {
    e.preventDefault();
  };

  const noOutlineStyle: React.CSSProperties = {
    outline: 'none',
    WebkitTapHighlightColor: 'transparent',
  };

  return (
    <div className="relative w-full p-1 sm:p-2 overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-35"
        style={{
          backgroundImage:
            'radial-gradient(circle at 20% 20%, rgba(0,245,255,0.10), transparent 45%), radial-gradient(circle at 85% 80%, rgba(255,45,146,0.06), transparent 45%)',
        }}
      />

      <svg
        viewBox="8 38 906 456"
        role="img"
        aria-label={MAP_ARIA_LABEL[lang]}
        className="relative z-10 w-full h-auto select-none block"
        style={noOutlineStyle}
      >
        <defs>
          <filter id="studioCyanGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="4.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <pattern id="studioGrid" width="32" height="32" patternUnits="userSpaceOnUse">
            <path
              d="M 32 0 L 0 0 0 32"
              fill="none"
              stroke="rgba(255,255,255,0.035)"
              strokeWidth="1"
            />
          </pattern>
        </defs>

        {/* Background Grid */}
        <rect x="0" y="0" width="930" height="520" fill="url(#studioGrid)" className="pointer-events-none" />

        {/* Desk Outline */}
        <path
          d="M 218 58 L 896 58 L 910 296 L 194 296 Z"
          fill="rgba(16, 22, 34, 0.56)"
          stroke="rgba(255,255,255,0.10)"
          strokeWidth="1.25"
          className="pointer-events-none"
        />
        <line x1="194" y1="296" x2="910" y2="296" stroke="rgba(0,245,255,0.15)" strokeWidth="1" className="pointer-events-none" />

        {/* ---------------------------------------------------------------
            NODE 1: ACOUSTIC UPRIGHT PIANO (3/4 Perspective Upright Silhouette)
           --------------------------------------------------------------- */}
        <g
          role="button"
          tabIndex={0}
          aria-label={`${labels.acoustic.title} (${labels.acoustic.subtitle})`}
          data-map-node="acoustic"
          onMouseDown={preventFocusFlash}
          onClick={() => onSelectNode('acoustic')}
          onKeyDown={handleKeyActivate('acoustic')}
          opacity={dimOpacity('acoustic')}
          style={noOutlineStyle}
          className="cursor-pointer transition-opacity duration-200 focus:outline-none"
        >
          <rect x="10" y="98" width="174" height="304" rx="12" fill="transparent" />

          {/* Top Badge */}
          <rect x="18" y="104" width="154" height="24" rx="12" fill="rgba(0, 245, 255, 0.14)" stroke="rgba(0, 245, 255, 0.45)" strokeWidth="1" />
          <circle cx="32" cy="116" r="3" fill="#00f5ff" className="animate-pulse" />
          <text x="101" y="120" textAnchor="middle" fill="#67e8f9" fontSize="10.5" fontWeight="700" fontFamily="Inter, sans-serif">
            {labels.acoustic.subtitle}
          </text>

          {/* 3/4 Isometric Top Lid & Right-Side Depth Cheek */}
          <path
            d="M 42 142 L 154 142 L 166 152 L 54 152 Z"
            fill="rgba(0, 245, 255, 0.08)"
            stroke={strokeFor('acoustic')}
            strokeWidth="1.2"
          />
          <path
            d="M 154 142 L 166 152 L 166 364 L 154 354 Z"
            fill="rgba(8, 12, 20, 0.94)"
            stroke={strokeFor('acoustic')}
            strokeWidth="1.2"
          />

          {/* Main Upper Soundboard Cabinet */}
          <path
            d="M 42 142 L 154 142 L 154 228 L 42 228 Z"
            fill={fillFor('acoustic')}
            stroke={strokeFor('acoustic')}
            strokeWidth={isHighlighted('acoustic') ? '2' : '1.3'}
            filter={isHighlighted('acoustic') ? 'url(#studioCyanGlow)' : undefined}
          />

          {/* Music Desk Ledge + Open Sheet Music Score */}
          <rect x="68" y="160" width="60" height="44" rx="2.5" fill="rgba(255,255,255,0.06)" stroke="rgba(0,245,255,0.42)" strokeWidth="1" />
          <line x1="98" y1="160" x2="98" y2="204" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
          {[170, 178, 186, 194].map((sy) => (
            <g key={sy}>
              <line x1="74" y1={sy} x2="93" y2={sy} stroke="rgba(255,255,255,0.28)" strokeWidth="0.9" />
              <line x1="103" y1={sy} x2="122" y2={sy} stroke="rgba(255,255,255,0.28)" strokeWidth="0.9" />
            </g>
          ))}
          <line x1="60" y1="205" x2="136" y2="205" stroke={strokeFor('acoustic')} strokeWidth="1.4" />

          {/* Lower Cabinet Body */}
          <path
            d="M 42 260 L 154 260 L 154 354 L 42 354 Z"
            fill="rgba(11, 16, 26, 0.92)"
            stroke={strokeFor('acoustic')}
            strokeWidth="1.2"
          />

          {/* Protruding Keybed Shelf + Angled Side Cheeks */}
          <path
            d="M 42 228 L 154 228 L 172 246 L 20 246 Z"
            fill="rgba(18, 26, 40, 0.95)"
            stroke={strokeFor('acoustic')}
            strokeWidth="1.3"
          />
          <rect
            x="20"
            y="246"
            width="152"
            height="14"
            rx="2.5"
            fill="rgba(15, 21, 32, 0.98)"
            stroke={strokeFor('acoustic')}
            strokeWidth={isHighlighted('acoustic') ? '1.8' : '1.3'}
          />
          <rect x="28" y="238" width="136" height="12" rx="1.5" fill="rgba(241, 245, 249, 0.78)" stroke="rgba(0,0,0,0.45)" strokeWidth="0.7" />
          {[34, 41, 52, 59, 66, 78, 85, 96, 103, 110, 122, 129, 140, 147, 154].map((kx) => (
            <rect key={kx} x={kx} y="238" width="4" height="7.5" rx="0.6" fill="#090d14" />
          ))}

          {/* Twin Vertical Front Legs */}
          <path d="M 26 260 L 34 260 L 34 354 L 22 354 Z" fill="rgba(18, 25, 38, 0.94)" stroke={strokeFor('acoustic')} strokeWidth="1.1" />
          <path d="M 158 260 L 166 260 L 170 354 L 158 354 Z" fill="rgba(18, 25, 38, 0.94)" stroke={strokeFor('acoustic')} strokeWidth="1.1" />

          {/* Floor 3-Pedal Box */}
          <rect x="78" y="340" width="40" height="14" rx="2" fill="rgba(10, 14, 22, 0.95)" stroke="rgba(255,255,255,0.16)" strokeWidth="0.9" />
          <rect x="85" y="343" width="6" height="9" rx="1.5" fill="#00f5ff" opacity="0.65" />
          <rect x="95" y="343" width="6" height="9" rx="1.5" fill="#00f5ff" opacity="0.65" />
          <rect x="105" y="343" width="6" height="9" rx="1.5" fill="#00f5ff" opacity="0.65" />

          <text x="96" y="384" textAnchor="middle" fill="#e2e8f0" fontSize="13.5" fontWeight="600" fontFamily="Inter, sans-serif">
            {labels.acoustic.title}
          </text>
        </g>

        {/* ---------------------------------------------------------------
            SIGNAL CABLES (USB-MIDI + Clickable Whole-Wire TRS Cables)
           --------------------------------------------------------------- */}
        <path
          d="M 526 320 L 526 202"
          fill="none"
          stroke={midiActive ? '#00f5ff' : 'rgba(255,255,255,0.20)'}
          strokeWidth={midiActive ? '2.4' : '1.4'}
          strokeDasharray="6 6"
          className={midiActive ? 'studio-signal-active pointer-events-none' : 'pointer-events-none'}
          filter={midiActive ? 'url(#studioCyanGlow)' : undefined}
        />

        <path
          d="M 652 136 L 690 136"
          fill="none"
          stroke={midiActive ? '#00f5ff' : 'rgba(255,255,255,0.20)'}
          strokeWidth={midiActive ? '2.2' : '1.4'}
          strokeDasharray="5 5"
          className={midiActive ? 'studio-signal-active pointer-events-none' : 'pointer-events-none'}
        />

        {/* TRS Balanced Audio Wires — Click Anywhere Along Either Cable */}
        <g
          role="button"
          tabIndex={0}
          aria-label={`${labels.cables.title} (${labels.cables.subtitle})`}
          data-map-node="cables"
          onMouseDown={preventFocusFlash}
          onClick={() => onSelectNode('cables')}
          onKeyDown={handleKeyActivate('cables')}
          style={noOutlineStyle}
          className="cursor-pointer group focus:outline-none"
        >
          <path
            d="M 712 162 L 712 252 L 266 252 L 266 204"
            fill="none"
            stroke="transparent"
            strokeWidth="26"
            pointerEvents="stroke"
          />
          <path
            d="M 736 162 L 736 252 L 856 252 L 856 204"
            fill="none"
            stroke="transparent"
            strokeWidth="26"
            pointerEvents="stroke"
          />
          <path
            d="M 712 162 L 712 252 L 266 252 L 266 204"
            fill="none"
            stroke={trsActive ? '#00f5ff' : 'rgba(255,255,255,0.24)'}
            strokeWidth={trsActive ? '2.8' : '1.7'}
            strokeDasharray="7 5"
            className={`${trsActive ? 'studio-signal-active' : 'group-hover:stroke-neon-cyan'} transition-colors`}
            filter={trsActive ? 'url(#studioCyanGlow)' : undefined}
          />
          <path
            d="M 736 162 L 736 252 L 856 252 L 856 204"
            fill="none"
            stroke={trsActive ? '#00f5ff' : 'rgba(255,255,255,0.24)'}
            strokeWidth={trsActive ? '2.8' : '1.7'}
            strokeDasharray="7 5"
            className={`${trsActive ? 'studio-signal-active' : 'group-hover:stroke-neon-cyan'} transition-colors`}
            filter={trsActive ? 'url(#studioCyanGlow)' : undefined}
          />
          <text
            x="796"
            y="272"
            textAnchor="middle"
            fill={isHighlighted('cables') ? '#00f5ff' : '#94a3b8'}
            fontSize="12"
            fontWeight="600"
            fontFamily="Inter, sans-serif"
            className="group-hover:fill-[#00f5ff] transition-colors"
          >
            {labels.cables.title}
          </text>
        </g>

        {mode === 'budget_midi' && (
          <path
            d="M 556 432 L 556 386"
            fill="none"
            stroke={pedalActive ? '#00f5ff' : 'rgba(255,255,255,0.24)'}
            strokeWidth={pedalActive ? '2.6' : '1.5'}
            strokeDasharray="5 5"
            className={pedalActive ? 'studio-signal-active pointer-events-none' : 'pointer-events-none'}
            filter={pedalActive ? 'url(#studioCyanGlow)' : undefined}
          />
        )}

        {/* ---------------------------------------------------------------
            NODE 4: STUDIO MONITORS
           --------------------------------------------------------------- */}
        <g opacity={dimOpacity('monitors')} className="transition-opacity duration-200">
          <g
            role="button"
            tabIndex={0}
            aria-label={labels.monitors.title}
            data-map-node="monitors"
            onMouseDown={preventFocusFlash}
            onClick={() => onSelectNode('monitors')}
            onKeyDown={handleKeyActivate('monitors')}
            style={noOutlineStyle}
            className="cursor-pointer focus:outline-none"
          >
            <rect
              x="228"
              y="84"
              width="76"
              height="118"
              rx="10"
              fill={fillFor('monitors')}
              stroke={strokeFor('monitors')}
              strokeWidth={isHighlighted('monitors') ? '2' : '1.3'}
              filter={isHighlighted('monitors') ? 'url(#studioCyanGlow)' : undefined}
            />
            <circle cx="266" cy="114" r="11" fill="none" stroke={strokeFor('monitors')} strokeWidth="1.4" />
            <circle cx="266" cy="114" r="3.5" fill="#00f5ff" opacity="0.85" />
            <circle cx="266" cy="158" r="22" fill="none" stroke={strokeFor('monitors')} strokeWidth="1.4" />
            <circle cx="266" cy="158" r="8" fill="rgba(0,245,255,0.12)" stroke={strokeFor('monitors')} strokeWidth="1" />
            <circle cx="291" cy="96" r="22" fill="transparent" />
            <circle cx="291" cy="96" r="4.5" fill="#00f5ff" className="animate-pulse" />
            <text x="266" y="222" textAnchor="middle" fill="#e2e8f0" fontSize="13" fontWeight="600" fontFamily="Inter, sans-serif">
              {labels.monitors.title}
            </text>
          </g>

          <g
            role="button"
            tabIndex={0}
            aria-label={`${labels.monitors.title} R`}
            data-map-node-secondary="monitors"
            onMouseDown={preventFocusFlash}
            onClick={() => onSelectNode('monitors')}
            onKeyDown={handleKeyActivate('monitors')}
            style={noOutlineStyle}
            className="cursor-pointer focus:outline-none"
          >
            <rect
              x="818"
              y="84"
              width="76"
              height="118"
              rx="10"
              fill={fillFor('monitors')}
              stroke={strokeFor('monitors')}
              strokeWidth={isHighlighted('monitors') ? '2' : '1.3'}
              filter={isHighlighted('monitors') ? 'url(#studioCyanGlow)' : undefined}
            />
            <circle cx="856" cy="114" r="11" fill="none" stroke={strokeFor('monitors')} strokeWidth="1.4" />
            <circle cx="856" cy="114" r="3.5" fill="#00f5ff" opacity="0.85" />
            <circle cx="856" cy="158" r="22" fill="none" stroke={strokeFor('monitors')} strokeWidth="1.4" />
            <circle cx="856" cy="158" r="8" fill="rgba(0,245,255,0.12)" stroke={strokeFor('monitors')} strokeWidth="1" />
          </g>
        </g>

        {/* ---------------------------------------------------------------
            NODE 7 & 8: PC DISPLAY FRAME
           --------------------------------------------------------------- */}
        <g>
          <rect
            x="386"
            y="62"
            width="266"
            height="140"
            rx="12"
            fill="rgba(10, 14, 22, 0.94)"
            stroke={
              isHighlighted('earmaster') || isHighlighted('software')
                ? 'rgba(0,245,255,0.45)'
                : 'rgba(255,255,255,0.18)'
            }
            strokeWidth="1.4"
            className="pointer-events-none"
          />
          <path
            d="M 502 202 L 536 202 L 546 218 L 492 218 Z"
            fill="rgba(255,255,255,0.08)"
            stroke="rgba(255,255,255,0.16)"
            strokeWidth="1.1"
            className="pointer-events-none"
          />

          <g
            role="button"
            tabIndex={0}
            aria-label={`${labels.earmaster.title} — ${labels.earmaster.subtitle}`}
            data-map-node="earmaster"
            onMouseDown={preventFocusFlash}
            onClick={() => onSelectNode('earmaster')}
            onKeyDown={handleKeyActivate('earmaster')}
            style={noOutlineStyle}
            className="cursor-pointer focus:outline-none"
          >
            <rect
              x="398"
              y="74"
              width="116"
              height="116"
              rx="9"
              fill={isHighlighted('earmaster') ? 'rgba(0, 245, 255, 0.17)' : 'rgba(0, 245, 255, 0.07)'}
              stroke={isHighlighted('earmaster') ? '#00f5ff' : 'rgba(0, 245, 255, 0.42)'}
              strokeWidth={isHighlighted('earmaster') ? '2' : '1.2'}
              filter={isHighlighted('earmaster') ? 'url(#studioCyanGlow)' : undefined}
            />
            <line x1="412" y1="102" x2="500" y2="102" stroke="rgba(255,255,255,0.18)" strokeWidth="1" />
            <line x1="412" y1="112" x2="500" y2="112" stroke="rgba(255,255,255,0.18)" strokeWidth="1" />
            <line x1="412" y1="122" x2="500" y2="122" stroke="rgba(255,255,255,0.18)" strokeWidth="1" />
            <circle cx="434" cy="112" r="4" fill="#00f5ff" />
            <circle cx="458" cy="102" r="4" fill="#00f5ff" />
            <circle cx="482" cy="122" r="4" fill="#ff2d92" />
            <circle cx="498" cy="88" r="4.5" fill="#00f5ff" className="animate-pulse" />
            <text x="456" y="156" textAnchor="middle" fill="#ffffff" fontSize="13.5" fontWeight="700" fontFamily="Inter, sans-serif">
              {labels.earmaster.title}
            </text>
            <text x="456" y="173" textAnchor="middle" fill="#67e8f9" fontSize="10.5" fontWeight="600" fontFamily="Inter, sans-serif">
              {labels.earmaster.subtitle}
            </text>
          </g>

          <g
            role="button"
            tabIndex={0}
            aria-label={labels.software.title}
            data-map-node="software"
            onMouseDown={preventFocusFlash}
            onClick={() => onSelectNode('software')}
            onKeyDown={handleKeyActivate('software')}
            opacity={isHighlighted('software') ? 1 : 0.88}
            style={noOutlineStyle}
            className="cursor-pointer transition-opacity duration-200 focus:outline-none"
          >
            <rect
              x="524"
              y="74"
              width="116"
              height="116"
              rx="9"
              fill={isHighlighted('software') ? 'rgba(0, 245, 255, 0.14)' : 'rgba(18, 25, 38, 0.90)'}
              stroke={isHighlighted('software') ? '#00f5ff' : 'rgba(255, 255, 255, 0.22)'}
              strokeWidth={isHighlighted('software') ? '2' : '1.2'}
              filter={isHighlighted('software') ? 'url(#studioCyanGlow)' : undefined}
            />
            {[542, 554, 566, 578, 590, 602, 614].map((bx, i) => {
              const h = [14, 24, 18, 28, 20, 25, 14][i];
              return (
                <rect
                  key={bx}
                  x={bx}
                  y={130 - h}
                  width="7"
                  height={h}
                  rx="2"
                  fill={i % 3 === 1 ? 'rgba(255,45,146,0.58)' : 'rgba(0,245,255,0.58)'}
                />
              );
            })}
            <circle cx="624" cy="88" r="4.5" fill="#00f5ff" className="animate-pulse" />
            <text x="582" y="156" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="700" fontFamily="Inter, sans-serif">
              {labels.software.title}
            </text>
            <text x="582" y="173" textAnchor="middle" fill="#94a3b8" fontSize="9.5" fontWeight="500" fontFamily="Inter, sans-serif">
              MuseScore • DAW
            </text>
          </g>
        </g>

        {/* ---------------------------------------------------------------
            NODE 5: AUDIO INTERFACE
           --------------------------------------------------------------- */}
        <g
          role="button"
          tabIndex={0}
          aria-label={labels.interface.title}
          data-map-node="interface"
          onMouseDown={preventFocusFlash}
          onClick={() => onSelectNode('interface')}
          onKeyDown={handleKeyActivate('interface')}
          opacity={dimOpacity('interface')}
          style={noOutlineStyle}
          className="cursor-pointer transition-opacity duration-200 focus:outline-none"
        >
          <rect x="676" y="102" width="112" height="86" rx="10" fill="transparent" />
          <rect
            x="686"
            y="112"
            width="82"
            height="48"
            rx="8"
            fill={fillFor('interface')}
            stroke={strokeFor('interface')}
            strokeWidth={isHighlighted('interface') ? '2' : '1.3'}
            filter={isHighlighted('interface') ? 'url(#studioCyanGlow)' : undefined}
          />
          <circle cx="708" cy="136" r="7" fill="rgba(255,255,255,0.06)" stroke={strokeFor('interface')} strokeWidth="1.2" />
          <circle cx="730" cy="136" r="7" fill="rgba(255,255,255,0.06)" stroke={strokeFor('interface')} strokeWidth="1.2" />
          <circle cx="752" cy="130" r="3" fill="#10b981" />
          <circle cx="752" cy="142" r="3" fill="#00f5ff" />
          <circle cx="756" cy="120" r="22" fill="transparent" />
          <circle cx="756" cy="120" r="4.5" fill="#00f5ff" className="animate-pulse" />
          <text x="727" y="178" textAnchor="middle" fill="#e2e8f0" fontSize="13" fontWeight="600" fontFamily="Inter, sans-serif">
            {labels.interface.title}
          </text>
          {mode === 'budget_midi' && (
            <text x="727" y="194" textAnchor="middle" fill="#67e8f9" fontSize="10.5" fontWeight="600" fontFamily="Inter, sans-serif">
              {OPTIONAL_TEXT[lang]}
            </text>
          )}
        </g>

        {/* ---------------------------------------------------------------
            NODE 2: PIANO / MIDI CONTROLLER
           --------------------------------------------------------------- */}
        <g
          role="button"
          tabIndex={0}
          aria-label={labels.piano.title}
          data-map-node="piano"
          onMouseDown={preventFocusFlash}
          onClick={() => onSelectNode('piano')}
          onKeyDown={handleKeyActivate('piano')}
          opacity={dimOpacity('piano')}
          style={noOutlineStyle}
          className="cursor-pointer transition-opacity duration-200 focus:outline-none"
        >
          <rect
            x={mode === 'budget_midi' ? 276 : 248}
            y={mode === 'budget_midi' ? 324 : 316}
            width={mode === 'budget_midi' ? 560 : 616}
            height={mode === 'budget_midi' ? 62 : 84}
            rx="10"
            fill={fillFor('piano')}
            stroke={strokeFor('piano')}
            strokeWidth={isHighlighted('piano') ? '2.2' : '1.4'}
            filter={isHighlighted('piano') ? 'url(#studioCyanGlow)' : undefined}
          />
          <rect
            x="306"
            y="334"
            width="500"
            height="38"
            rx="4"
            fill="rgba(255,255,255,0.04)"
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="1"
          />
          {[0, 1, 2, 3, 4, 5, 6].map((oct) => {
            const ox = 318 + oct * 68;
            return (
              <g key={oct} fill="rgba(0,0,0,0.85)" stroke="rgba(255,255,255,0.22)" strokeWidth="0.7">
                <rect x={ox} y="334" width="6" height="22" rx="1" />
                <rect x={ox + 10} y="334" width="6" height="22" rx="1" />
                <rect x={ox + 26} y="334" width="6" height="22" rx="1" />
                <rect x={ox + 36} y="334" width="6" height="22" rx="1" />
                <rect x={ox + 46} y="334" width="6" height="22" rx="1" />
              </g>
            );
          })}

          {mode === 'full_setup' && (
            <g>
              <line x1="340" y1="400" x2="340" y2="454" stroke="rgba(255,255,255,0.16)" strokeWidth="2" />
              <line x1="772" y1="400" x2="772" y2="454" stroke="rgba(255,255,255,0.16)" strokeWidth="2" />
              <rect x="500" y="448" width="112" height="16" rx="4" fill="rgba(16,22,34,0.9)" stroke="rgba(255,255,255,0.18)" strokeWidth="1" />
              <rect x="524" y="452" width="10" height="8" rx="2" fill="#00f5ff" opacity="0.55" />
              <rect x="551" y="452" width="10" height="8" rx="2" fill="#00f5ff" opacity="0.55" />
              <rect x="578" y="452" width="10" height="8" rx="2" fill="#00f5ff" opacity="0.55" />
            </g>
          )}

          <circle cx="806" cy="330" r="22" fill="transparent" />
          <circle cx="806" cy="330" r="5" fill="#00f5ff" className="animate-pulse" />
          <text
            x="556"
            y={mode === 'budget_midi' ? 409 : 426}
            textAnchor="middle"
            fill="#f8fafc"
            fontSize="14"
            fontWeight="700"
            fontFamily="Inter, sans-serif"
          >
            {labels.piano.title} · {labels.piano.subtitle}
          </text>
        </g>

        {/* ---------------------------------------------------------------
            NODE 3: SUSTAIN PEDAL (Budget MIDI Mode Only)
           --------------------------------------------------------------- */}
        {mode === 'budget_midi' && (
          <g
            role="button"
            tabIndex={0}
            aria-label={labels.pedal.title}
            data-map-node="pedal"
            onMouseDown={preventFocusFlash}
            onClick={() => onSelectNode('pedal')}
            onKeyDown={handleKeyActivate('pedal')}
            opacity={dimOpacity('pedal')}
            style={noOutlineStyle}
            className="cursor-pointer transition-opacity duration-200 focus:outline-none"
          >
            <rect x="506" y="424" width="100" height="60" rx="10" fill="transparent" />
            <rect
              x="522"
              y="432"
              width="68"
              height="36"
              rx="7"
              fill={fillFor('pedal')}
              stroke={strokeFor('pedal')}
              strokeWidth={isHighlighted('pedal') ? '2' : '1.4'}
              filter={isHighlighted('pedal') ? 'url(#studioCyanGlow)' : undefined}
            />
            <rect x="544" y="439" width="24" height="22" rx="3" fill="rgba(0,245,255,0.22)" stroke="#00f5ff" strokeWidth="1" />
            <circle cx="580" cy="440" r="18" fill="transparent" />
            <circle cx="580" cy="440" r="4.5" fill="#00f5ff" className="animate-pulse" />
            <text x="556" y="486" textAnchor="middle" fill="#67e8f9" fontSize="12.5" fontWeight="600" fontFamily="Inter, sans-serif">
              {labels.pedal.title} ({labels.pedal.subtitle})
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}
