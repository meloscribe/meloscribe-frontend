import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Cable,
  Info,
  Music2,
  Piano,
  Sliders,
  Sparkles,
  Volume2,
  Waves,
} from 'lucide-react';
import StudioMapBlueprint, { StudioLanguage, StudioMapNodeId } from '../components/StudioMapBlueprint';
import studioGearData from '../data/studioGear.json';
import {
  ClickSurface,
  getApiBase,
  StudioMode,
  trackAmazonClick,
  trackStudioEvent,
} from '../lib/outboundTracker';

interface StudioProps {
  onBack: () => void;
  language?: string;
}

type LangKey = StudioLanguage;
type CurrencyCode = 'EUR' | 'USD' | 'GBP';
type LocalizedString = Record<LangKey, string>;

interface GearItem {
  slug: string;
  mapNode: StudioMapNodeId | 'pc_software';
  modes: StudioMode[];
  isAffiliate: boolean;
  enabled: boolean;
  icon: string;
  categoryLabel: LocalizedString;
  priceType?: 'free' | 'paid_keysight';
  ownedModel?: string;
  ownedStatus?: 'discontinued';
  title: string;
  anchorTitle?: string;
  note: LocalizedString;
  connectedTo?: Array<StudioMapNodeId | 'pc_software'>;
  amazonUrl?: string;
  thomann?: {
    enabled: boolean;
    slug: string;
    targetUrl: string;
  };
  goSlug?: string;
  partner?: string;
  ctaLabel?: LocalizedString;
}

interface CurrencyCosts {
  newRetailEn: string;
  newRetailEu: string;
  rangeAllInEn: string;
  rangeAllInEu: string;
  totalCheckEn: string;
  totalCheckEu: string;
  preCheckEn: string;
  preCheckEu: string;
  postTuningEn: string;
  postTuningEu: string;
  transportRangeEn: string;
  transportRangeEu: string;
  freeZeroEu: string;
  moversRangeEn: string;
  moversRangeEu: string;
  keysightPriceEn: string;
  keysightPriceEu: string;
}

const CURRENCY_COSTS: Record<CurrencyCode, CurrencyCosts> = {
  EUR: {
    newRetailEn: '€4,000–€8,000+',
    newRetailEu: '4.000–8.000 €+',
    rangeAllInEn: '~€300–€600',
    rangeAllInEu: 'ca. 300–600 €',
    totalCheckEn: '~€250',
    totalCheckEu: '~250 €',
    preCheckEn: '~€130',
    preCheckEu: '~130 €',
    postTuningEn: '~€120',
    postTuningEu: 'ca. 120 €',
    transportRangeEn: '€0–€350',
    transportRangeEu: '0–350 €',
    freeZeroEu: '0 €',
    moversRangeEn: '~€250–€350',
    moversRangeEu: 'ca. 250–350 €',
    keysightPriceEn: '~€18',
    keysightPriceEu: '~18 €',
  },
  USD: {
    newRetailEn: '$4,000–$8,000+',
    newRetailEu: '4.000–8.000 $+',
    rangeAllInEn: '~$300–$600',
    rangeAllInEu: 'ca. 300–600 $',
    totalCheckEn: '~$250',
    totalCheckEu: '~250 $',
    preCheckEn: '~$130',
    preCheckEu: '~130 $',
    postTuningEn: '~$120',
    postTuningEu: 'ca. 120 $',
    transportRangeEn: '$0–$350',
    transportRangeEu: '0–350 $',
    freeZeroEu: '0 $',
    moversRangeEn: '~$250–$350',
    moversRangeEu: 'ca. 250–350 $',
    keysightPriceEn: '~$20',
    keysightPriceEu: '~$20',
  },
  GBP: {
    newRetailEn: '£3,500–£7,000+',
    newRetailEu: '3.500–7.000 £+',
    rangeAllInEn: '~£250–£500',
    rangeAllInEu: 'ca. 250–500 £',
    totalCheckEn: '~£220',
    totalCheckEu: '~220 £',
    preCheckEn: '~£110',
    preCheckEu: '~110 £',
    postTuningEn: '~£110',
    postTuningEu: 'ca. 110 £',
    transportRangeEn: '£0–£300',
    transportRangeEu: '0–300 £',
    freeZeroEu: '0 £',
    moversRangeEn: '~£210–£300',
    moversRangeEu: 'ca. 210–300 £',
    keysightPriceEn: '~£16',
    keysightPriceEu: '~£16',
  },
};

function detectInitialCurrency(): CurrencyCode {
  if (typeof window !== 'undefined') {
    const qsCur = new URLSearchParams(window.location.search).get('currency')?.toUpperCase();
    if (qsCur === 'GBP' || qsCur === 'USD' || qsCur === 'EUR') return qsCur;
    const cached = sessionStorage.getItem('meloscribe_studio_currency')?.toUpperCase();
    if (cached === 'GBP' || cached === 'USD' || cached === 'EUR') return cached;

    const navLang = (navigator.language || '').toLowerCase();
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (navLang === 'en-gb' || tz === 'Europe/London') return 'GBP';
    if (
      navLang.startsWith('en-us') ||
      navLang.startsWith('en-ca') ||
      navLang.startsWith('en-au') ||
      tz.startsWith('America/')
    ) {
      return 'USD';
    }
  }
  return 'EUR';
}

function getCopy(lang: LangKey, currency: CurrencyCode) {
  const c = CURRENCY_COSTS[currency] || CURRENCY_COSTS.EUR;

  if (lang === 'de') {
    return {
      title: 'Mein Klavier- & Audio-Equipment',
      subtitle: 'Alles, was ich wirklich nutze, um nach Gehör zu spielen, zu üben und aufzunehmen – vom geschenkten Akustik-Klavier bis zum einfachen PC-Setup zum Nachbauen.',
      disclosure:
        'Werbung / Transparenz: Einige Links auf dieser Seite sind Affiliate-Links. Als Amazon-Partner verdiene ich an qualifizierten Verkäufen – für dich entstehen keine Mehrkosten. Eingestellte Geräte verlinken auf den aktuellen Nachfolger.',
      modeFull: 'Mein Full Setup (Digitalpiano)',
      modeBudget: 'Budget PC / MIDI Setup',
      bestForPc: 'Ideal am PC',
      myDeskLabel: 'Auf meinem Tisch:',
      discontinuedTag: 'Eingestellt',
      connectedToLabel: 'Verbunden mit:',
      checkAmazonCta: 'Aktuellen Preis auf Amazon prüfen',
      thomannCta: 'Thomann (EU)',
      freeLabel: 'Kostenlos',
      keysightPriceLabel: c.keysightPriceEu,
      acousticCategory: 'Akustik-Klavier',
      acousticTitle: 'Akustisches Klavier (Kleinanzeigen-Tipp)',
      acousticIntro: `Ein gutes neues Klavier kostet im Laden schnell ${c.newRetailEu}. Für echtes Spielgefühl und Gehörbildung schlägt nichts echte Hämmer – auf Kleinanzeigen verschenken Familien regelmäßig brauchbare Klaviere gegen Abholung. Wenn du ehrlich mit ${c.rangeAllInEu} Nebenkosten (Check, Transport & Stimmung) rechnest, bekommst du ein echtes Klavier für einen Bruchteil des Neupreises:`,
      acousticSteps: [
        {
          title: '1. Vor Ort jede Taste anspielen',
          desc: 'Alle Tasten von ganz unten bis ganz oben anspielen, Pedale auf Spiel und Quietschen prüfen und innen kurz mit der Taschenlampe nach Rissen in Steg oder Resonanzboden leuchten.',
        },
        {
          title: `2. Stimmer-Check vorab + Stimmung (${c.totalCheckEu} gesamt)`,
          desc: `Steck vor dem Abtransport ${c.preCheckEu} in einen lokalen Klavierstimmer, der prüft, ob die Stimmwirbel noch halten und der Resonanzboden sauber ist. Nach dem Umzug 2–3 Wochen akklimatisieren lassen und dann ${c.postTuningEu} fürs Stimmen einplanen.`,
        },
        {
          title: `3. Transport sauber planen (${c.transportRangeEu})`,
          desc: `Erst wenn der Stimmer grünes Licht gibt: ${c.freeZeroEu} mit eigenem Anhänger und starken Helfern samt Tragegurten – sonst ${c.moversRangeEu} für einen Klaviertransport.`,
        },
      ],
      softwareCategory: 'Software & VSTs',
      backHome: 'Zurück zur Startseite',
      quickPills: {
        acoustic: 'Akustik-Klavier',
        piano: 'Digitalpiano / MIDI',
        pedal: 'Sustain-Pedal',
        interface: 'Audio-Interface',
        monitors: 'Studiomonitore',
        cables: 'TRS-Kabel',
        earmaster: 'EarMaster',
        software: 'Software & VSTs',
      } as Record<StudioMapNodeId, string>,
    };
  }

  if (lang === 'fr') {
    return {
      title: 'Mon Matériel Piano & Audio',
      subtitle: "Tout ce que j'utilise vraiment chez moi pour relever à l'oreille, travailler et enregistrer : du piano droit d'occasion gratuit au petit setup PC accessible.",
      disclosure:
        'Transparence : Certains liens sur cette page sont des liens affiliés sans coût supplémentaire pour toi. En tant que Partenaire Amazon, je perçois une commission sur les achats éligibles. Les modèles arrêtés renvoient vers leur successeur.',
      modeFull: 'Mon Setup Complet (Numérique)',
      modeBudget: 'Setup PC / MIDI Budget',
      bestForPc: 'Idéal sur PC',
      myDeskLabel: 'Sur mon bureau :',
      discontinuedTag: 'Arrêté',
      connectedToLabel: 'Relié à :',
      checkAmazonCta: 'Voir le prix actuel sur Amazon',
      thomannCta: 'Thomann (UE)',
      freeLabel: 'Gratuit',
      keysightPriceLabel: c.keysightPriceEu,
      acousticCategory: 'Piano acoustique',
      acousticTitle: 'Piano droit acoustique (Astuce Leboncoin)',
      acousticIntro: `Un bon piano droit neuf monte vite à ${c.newRetailEu}. Pour le toucher et l'oreille, rien ne remplace de vrais marteaux – sur Leboncoin, des familles donnent régulièrement de bons pianos juste pour faire de la place. En comptant ${c.rangeAllInEu} tout compris (vérification, transport, accord), tu repars avec un vrai acoustique pour une fraction du neuf :`,
      acousticSteps: [
        {
          title: '1. Essayer chaque touche sur place',
          desc: "Joue toutes les notes d'un bout à l'autre, teste les pédales et jette un coup d'œil dedans à la lampe pour vérifier qu'aucune fissure ne traverse le chevalet ou la table d'harmonie.",
        },
        {
          title: `2. Avis d'accordeur + accord après coup (${c.totalCheckEu} total)`,
          desc: `Avant de louer un camion, appelle un accordeur (${c.preCheckEu}) pour vérifier si les chevilles tiennent encore l'accord et si la table est saine. Une fois chez toi, laisse le bois s'adapter 2–3 semaines avant l'accord complet (${c.postTuningEu}).`,
        },
        {
          title: `3. Organiser le transport (${c.transportRangeEu})`,
          desc: `Seulement après le feu vert du technicien : ${c.freeZeroEu} avec une remorque et des amis costauds équipés de sangles, sinon ${c.moversRangeEu} avec des déménageurs de piano.`,
        },
      ],
      softwareCategory: 'Logiciels & VST',
      backHome: "Retour à l'accueil",
      quickPills: {
        acoustic: 'Piano acoustique',
        piano: 'Piano / MIDI',
        pedal: 'Pédale sustain',
        interface: 'Interface audio',
        monitors: 'Enceintes studio',
        cables: 'Câbles TRS',
        earmaster: 'EarMaster',
        software: 'Logiciels & VST',
      } as Record<StudioMapNodeId, string>,
    };
  }

  if (lang === 'es') {
    return {
      title: 'Mi Equipo de Piano y Audio',
      subtitle: 'Todo lo que uso de verdad en casa para sacar temas de oído, practicar y grabar: desde un piano vertical de segunda mano hasta un setup sencillo de PC.',
      disclosure:
        'Transparencia: Algunos enlaces son de afiliado sin coste extra para ti. Como Afiliado de Amazon recibo ingresos por compras elegibles. Los modelos descatalogados enlazan con su sucesor actual.',
      modeFull: 'Mi Setup Completo (Piano Digital)',
      modeBudget: 'Setup PC / MIDI Económico',
      bestForPc: 'Ideal en PC',
      myDeskLabel: 'En mi mesa:',
      discontinuedTag: 'Descatalogado',
      connectedToLabel: 'Conectado a:',
      checkAmazonCta: 'Ver precio actual en Amazon',
      thomannCta: 'Thomann (UE)',
      freeLabel: 'Gratis',
      keysightPriceLabel: c.keysightPriceEu,
      acousticCategory: 'Piano acústico',
      acousticTitle: 'Piano vertical acústico (Truco Wallapop)',
      acousticIntro: `Un piano vertical nuevo decente ronda fácilmente los ${c.newRetailEu}. Para el tacto y el oído nada supera a los macillos reales, y en Wallapop muchas familias regalan buenos pianos solo por ahorrarse el porte. Si cuentas con ${c.rangeAllInEu} en total (revisión, mudanza y afinación), te llevas un acústico de verdad por una fracción de lo que vale nuevo:`,
      acousticSteps: [
        {
          title: '1. Probar cada tecla en persona',
          desc: 'Toca todas las teclas de un extremo a otro, revisa que los pedales respondan sin ruidos raros y mira por dentro con una linterna que no haya grietas en la tabla armónica ni en los puentes.',
        },
        {
          title: `2. Revisión previa + afinación en casa (${c.totalCheckEu} total)`,
          desc: `Antes de moverlo, paga a un afinador (${c.preCheckEu}) para que compruebe si las clavijas aguantan la afinación y cómo está la tabla armónica. Al llegar a casa, déjalo reposar 2–3 semanas antes de pagar ${c.postTuningEu} por afinarlo.`,
        },
        {
          title: `3. Cuadrar el porte (${c.transportRangeEu})`,
          desc: `Solo cuando el técnico dé el visto bueno: ${c.freeZeroEu} si tienes remolque y gente fuerte con cinchas de mudanza, o ${c.moversRangeEu} con transportistas de pianos.`,
        },
      ],
      softwareCategory: 'Software y VSTs',
      backHome: 'Volver al inicio',
      quickPills: {
        acoustic: 'Piano acústico',
        piano: 'Piano / MIDI',
        pedal: 'Pedal sustain',
        interface: 'Interfaz audio',
        monitors: 'Monitores estudio',
        cables: 'Cables TRS',
        earmaster: 'EarMaster',
        software: 'Software y VSTs',
      } as Record<StudioMapNodeId, string>,
    };
  }

  if (lang === 'it') {
    return {
      title: 'La Mia Attrezzatura Piano & Audio',
      subtitle: 'Tutto quello che uso davvero a casa per suonare a orecchio, studiare e registrare: dal verticale trovato gratis al setup PC semplice per ogni budget.',
      disclosure:
        "Trasparenza: Alcuni link sono affiliati senza alcun costo extra per te. In qualità di Affiliato Amazon ricevo un compenso sugli acquisti idonei. I prodotti fuori produzione rimandano al modello attuale.",
      modeFull: 'Setup Completo (Piano Digitale)',
      modeBudget: 'Setup PC / MIDI Budget',
      bestForPc: 'Ottimo per PC',
      myDeskLabel: 'Sulla mia scrivania:',
      discontinuedTag: 'Fuori produzione',
      connectedToLabel: 'Collegato a:',
      checkAmazonCta: 'Verifica prezzo su Amazon',
      thomannCta: 'Thomann (UE)',
      freeLabel: 'Gratuito',
      keysightPriceLabel: c.keysightPriceEu,
      acousticCategory: 'Piano acustico',
      acousticTitle: 'Pianoforte verticale acustico (Trucco Subito)',
      acousticIntro: `Un buon pianoforte verticale nuovo supera facilmente i ${c.newRetailEu}. Per tocco e orecchio niente batte i martelletti veri, e su Subito.it molte famiglie regalano verticali ancora ottimi pur di liberare la stanza. Mettendo in conto ${c.rangeAllInEu} tutto compreso (controllo, trasporto e accordatura), porti a casa un acustico vero a una frazione del nuovo:`,
      acousticSteps: [
        {
          title: '1. Provarlo dal vivo tasto per tasto',
          desc: 'Suona ogni tasto dal basso verso l’alto, controlla i pedali e guarda dentro con la torcia del telefono per escludere crepe su ponticelli o tavola armonica.',
        },
        {
          title: `2. Controllo pre-ritiro + accordatura finale (${c.totalCheckEu} totali)`,
          desc: `Prima di organizzare il furgone, fai venire un accordatore (${c.preCheckEu}) a controllare che le caviglie tengano l’accordatura e che la tavola armonica sia sana. Dopo il trasloco lascialo ambientare 2–3 settimane e poi fai fare l'accordatura completa (${c.postTuningEu}).`,
        },
        {
          title: `3. Organizzare il trasporto (${c.transportRangeEu})`,
          desc: `Solo dopo l'ok del tecnico: ${c.freeZeroEu} se hai furgone e amici robusti con cinghie da trasloco, oppure ${c.moversRangeEu} affidandoti a trasportatori specializzati.`,
        },
      ],
      softwareCategory: 'Software e VST',
      backHome: 'Torna alla home',
      quickPills: {
        acoustic: 'Piano acustico',
        piano: 'Piano / MIDI',
        pedal: 'Pedale sustain',
        interface: 'Interfaccia audio',
        monitors: 'Monitor studio',
        cables: 'Cavi TRS',
        earmaster: 'EarMaster',
        software: 'Software e VST',
      } as Record<StudioMapNodeId, string>,
    };
  }

  // English default
  return {
    title: 'My Piano & Audio Gear',
    subtitle: 'Everything I actually use to play by ear, practice, and record at home—from a free second-hand upright to a simple PC setup you can replicate on any budget.',
    disclosure:
      'Transparency: Some links are affiliate links at no extra cost to you. As an Amazon Associate I earn from qualifying purchases. Discontinued gear links to its current successor.',
    modeFull: 'My Full Setup (Digital Piano)',
    modeBudget: 'Budget PC / MIDI Setup',
    bestForPc: 'Best for PC',
    myDeskLabel: 'My Desk:',
    discontinuedTag: 'Discontinued',
    connectedToLabel: 'Connected to:',
    checkAmazonCta: 'Check Current Price on Amazon',
    thomannCta: 'Thomann (EU)',
    freeLabel: 'Free',
    keysightPriceLabel: c.keysightPriceEn,
    acousticCategory: 'Acoustic Room',
    acousticTitle: 'Acoustic Upright Piano (Classifieds Hack)',
    acousticIntro: `A decent new upright piano costs ${c.newRetailEn} easily. Nothing beats real hammers for key feel and training your ear—and families regularly give solid uprights away for free on local classifieds just to clear out the room. Once you budget ${c.rangeAllInEn} all-in for inspection, moving, and tuning, you end up with a real piano for a fraction of dealer retail:`,
    acousticSteps: [
      {
        title: '1. Test Every Single Key in Person',
        desc: 'Play from the bottom note to the top, press all pedals for squeaks or slack, and shine a phone flashlight inside for any cracks on the bridges or soundboard.',
      },
      {
        title: `2. Tuner Pre-Check + Post-Move Tuning (${c.totalCheckEn})`,
        desc: `Before hiring movers, pay a local piano tech (${c.preCheckEn}) to test if the pinblock still holds a tune and check the soundboard. Once inside your place, let the wood settle for 2–3 weeks before spending ${c.postTuningEn} on the full tuning.`,
      },
      {
        title: `3. Plan the Move (${c.transportRangeEn})`,
        desc: `Only book transport after the tech gives the green light: free if you have a trailer and strong friends with lifting straps, or ${c.moversRangeEn} for dedicated piano movers.`,
      },
    ],
    softwareCategory: 'Software & VSTs',
    backHome: 'Back to Home',
    quickPills: {
      acoustic: 'Acoustic Piano',
      piano: 'Digital Piano / MIDI',
      pedal: 'Sustain Pedal',
      interface: 'Audio Interface',
      monitors: 'Studio Monitors',
      cables: 'TRS Cables',
      earmaster: 'EarMaster',
      software: 'Software & VSTs',
    } as Record<StudioMapNodeId, string>,
  };
}

function renderIcon(iconKey: string) {
  const cls = 'w-4 h-4 text-neon-cyan';
  switch (iconKey) {
    case 'piano':
      return <Piano className={cls} />;
    case 'sliders':
      return <Sliders className={cls} />;
    case 'speaker':
      return <Volume2 className={cls} />;
    case 'cable':
      return <Cable className={cls} />;
    case 'ear':
    case 'music':
      return <Music2 className={cls} />;
    case 'waves':
      return <Waves className={cls} />;
    default:
      return <Sparkles className={cls} />;
  }
}

function normalizeConnectedNode(raw: StudioMapNodeId | 'pc_software'): StudioMapNodeId {
  return raw === 'pc_software' ? 'earmaster' : raw;
}

const VALID_LANGS: readonly LangKey[] = ['en', 'de', 'fr', 'es', 'it'];

function resolveGearTrafficSource(): string {
  if (typeof window === 'undefined') return '/studio';
  const qs = new URLSearchParams(window.location.search);
  const raw = (qs.get('src') || qs.get('utm_source') || '').trim().toLowerCase();
  const allowed: Record<string, string> = {
    youtube: '/youtube',
    yt: '/youtube',
    library: '/library',
    tiktok: '/tiktok',
    instagram: '/instagram',
    ig: '/instagram',
    pinterest: '/pinterest',
    facebook: '/facebook',
    fb: '/facebook',
    threads: '/threads',
  };
  if (raw && allowed[raw]) return allowed[raw];
  const ref = (document.referrer || '').toLowerCase();
  if (ref.includes('youtube.com') || ref.includes('youtu.be')) return '/youtube';
  if (ref.includes('tiktok.com')) return '/tiktok';
  if (ref.includes('instagram.com')) return '/instagram';
  if (ref.includes('pinterest.')) return '/pinterest';
  if (ref.includes('facebook.com')) return '/facebook';
  return '/studio';
}

export default function Studio({ onBack, language = 'en' }: StudioProps) {
  const rawCode = (language || '').toLowerCase().split('-')[0].split('_')[0] as LangKey;
  const lang: LangKey = VALID_LANGS.includes(rawCode) ? rawCode : 'en';
  const apiBase = getApiBase();

  const [currency, setCurrency] = useState<CurrencyCode>(() => detectInitialCurrency());
  const [activeMode, setActiveMode] = useState<StudioMode>('full_setup');
  const [selectedNode, setSelectedNode] = useState<StudioMapNodeId>('piano');
  const trackedPageViewRef = useRef<boolean>(false);
  const sourcePageRef = useRef<string>('/studio');

  const t = useMemo(() => getCopy(lang, currency), [lang, currency]);

  useEffect(() => {
    if (trackedPageViewRef.current) return;
    trackedPageViewRef.current = true;
    const src = resolveGearTrafficSource();
    sourcePageRef.current = src;
    trackStudioEvent({
      event_type: 'page_view',
      active_mode: 'full_setup',
      source_page: src,
    });

    const qsCur = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('currency')?.toUpperCase() : null;
    if (!qsCur) {
      fetch(`${apiBase}/api/public/currency`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          const cur = String(data?.currency || '').toUpperCase();
          const ctry = String(data?.country || '').toUpperCase();
          const isLocalFallback =
            typeof window !== 'undefined' &&
            (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') &&
            ctry === 'DE';
          if (!isLocalFallback && (cur === 'GBP' || cur === 'USD' || cur === 'EUR')) {
            setCurrency(cur);
            try {
              sessionStorage.setItem('meloscribe_studio_currency', cur);
            } catch {}
          }
        })
        .catch(() => {});
    }
  }, [apiBase]);

  const enabledGear = useMemo(() => {
    const raw = (studioGearData.gear || []) as GearItem[];
    return raw.filter((item) => item.enabled);
  }, []);

  const modeGear = useMemo(
    () => enabledGear.filter((item) => item.modes.includes(activeMode)),
    [enabledGear, activeMode]
  );

  const earMasterItem = useMemo(
    () => modeGear.find((it) => it.slug === 'earmaster') || null,
    [modeGear]
  );

  const softwareItems = useMemo(
    () => modeGear.filter((it) => it.mapNode === 'pc_software' && it.slug !== 'earmaster'),
    [modeGear]
  );

  const inspectedHardwareItem = useMemo(() => {
    if (selectedNode === 'acoustic' || selectedNode === 'earmaster' || selectedNode === 'software') {
      return null;
    }
    return modeGear.find((it) => it.mapNode === selectedNode) || modeGear.find((it) => it.mapNode === 'piano') || null;
  }, [modeGear, selectedNode]);

  const handleModeSwitch = (nextMode: StudioMode) => {
    if (nextMode === activeMode) return;
    setActiveMode(nextMode);
    if (nextMode === 'full_setup' && selectedNode === 'pedal') {
      setSelectedNode('piano');
    }
    trackStudioEvent({
      event_type: 'mode_switch',
      active_mode: nextMode,
      source_page: sourcePageRef.current,
    });
  };

  const handleSelectNode = (nodeId: StudioMapNodeId) => {
    setSelectedNode(nodeId);
    let slug: string = nodeId;
    if (nodeId === 'acoustic') {
      slug = 'acoustic-upright-piano';
      trackStudioEvent({
        event_type: 'acoustic_tip_open',
        item_slug: slug,
        active_mode: activeMode,
        source_page: sourcePageRef.current,
      });
    } else if (nodeId === 'earmaster') {
      slug = 'earmaster';
    } else if (nodeId === 'software') {
      slug = 'software-vsts';
    } else {
      const hit = modeGear.find((it) => it.mapNode === nodeId);
      slug = hit ? hit.slug : nodeId;
    }
    trackStudioEvent({
      event_type: 'node_inspect',
      item_slug: slug,
      active_mode: activeMode,
      source_page: sourcePageRef.current,
    });
  };

  const buildGoUrl = (slug: string, surface: ClickSurface) =>
    `${apiBase}/go/${encodeURIComponent(slug)}?surface=${encodeURIComponent(surface)}&mode=${encodeURIComponent(activeMode)}&src=${encodeURIComponent(sourcePageRef.current)}`;

  const renderActionPills = (item: GearItem, surface: ClickSurface) => {
    if (!item.isAffiliate) {
      return null;
    }

    return (
      <div className="flex flex-wrap items-center gap-2">
        {item.amazonUrl && (
          <a
            href={item.amazonUrl}
            target="_blank"
            rel="noopener noreferrer sponsored"
            data-affiliate-slug={item.slug}
            data-affiliate-partner="amazon"
            data-click-surface={surface}
            onClick={() => {
              trackAmazonClick({
                slug: item.slug,
                partner: 'amazon',
                target_url: item.amazonUrl!,
                click_surface: surface,
                active_mode: activeMode,
                source_page: sourcePageRef.current,
              });
            }}
            className="flex-1 justify-center px-4 py-2 rounded-lg text-xs font-semibold text-white border border-neon-cyan/55 bg-gradient-to-r from-neon-cyan/15 to-neon-pink/15 hover:from-neon-cyan/25 hover:to-neon-pink/25 hover:border-neon-cyan hover:shadow-neon-cyan-subtle inline-flex items-center gap-1.5 transition-all whitespace-nowrap cursor-pointer"
          >
            <span>{t.checkAmazonCta}</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-neon-cyan shrink-0" />
          </a>
        )}

        {item.thomann?.enabled && item.thomann.targetUrl && item.thomann.slug && (
          <a
            href={buildGoUrl(item.thomann.slug, surface)}
            target="_blank"
            rel="noopener noreferrer sponsored"
            data-affiliate-slug={item.thomann.slug}
            data-affiliate-partner="thomann"
            data-click-surface={surface}
            className="px-3.5 py-2 rounded-lg text-xs font-semibold text-gray-200 border border-white/15 bg-white/[0.04] hover:border-neon-cyan/55 hover:text-white inline-flex items-center gap-1.5 transition-all whitespace-nowrap cursor-pointer"
          >
            <span>{t.thomannCta}</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-neon-cyan shrink-0" />
          </a>
        )}

        {item.goSlug && (
          <a
            href={buildGoUrl(item.goSlug, surface)}
            target="_blank"
            rel="noopener noreferrer sponsored"
            data-affiliate-slug={item.goSlug}
            data-affiliate-partner={item.partner || 'earmaster'}
            data-click-surface={surface}
            className="flex-1 justify-center px-4 py-2 rounded-lg text-xs font-semibold text-white border border-neon-cyan/55 bg-gradient-to-r from-neon-cyan/15 to-neon-pink/15 hover:from-neon-cyan/25 hover:to-neon-pink/25 hover:border-neon-cyan hover:shadow-neon-cyan-subtle inline-flex items-center gap-1.5 transition-all whitespace-nowrap cursor-pointer"
          >
            <span>{item.ctaLabel ? item.ctaLabel[lang] : 'Try'}</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-neon-cyan shrink-0" />
          </a>
        )}
      </div>
    );
  };

  const quickPillOrder: StudioMapNodeId[] =
    activeMode === 'budget_midi'
      ? ['acoustic', 'piano', 'pedal', 'interface', 'monitors', 'cables', 'earmaster', 'software']
      : ['acoustic', 'piano', 'interface', 'monitors', 'cables', 'earmaster', 'software'];

  return (
    <section className="relative pt-24 sm:pt-28 pb-12 px-4 sm:px-6 lg:px-8 min-h-[85vh] overflow-hidden bg-[#0a0d12]">
      {/* Radial Ambient Dark-Glass Glows matching My Library */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            'radial-gradient(circle at 12% 14%, rgba(0, 245, 255, 0.08) 0%, transparent 42%), radial-gradient(circle at 86% 24%, rgba(255, 45, 146, 0.05) 0%, transparent 40%), radial-gradient(circle at 50% 92%, rgba(20, 184, 166, 0.07) 0%, transparent 45%)',
        }}
      />

      <div className="relative z-10 max-w-7xl w-full mx-auto space-y-5">
        {/* 1. Calm Compact Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex p-2.5 rounded-full bg-neon-cyan/10 border border-neon-cyan/20 relative">
            <div className="absolute inset-0 bg-neon-cyan/10 rounded-full blur-xl animate-pulse" />
            <Music2 className="w-6 h-6 text-neon-cyan relative z-10" />
          </div>

          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
            {t.title}
          </h1>
          <p className="text-xs sm:text-sm text-gray-400 max-w-2xl mx-auto">{t.subtitle}</p>
        </div>

        {/* 2. Centered Setup-Mode Segmented Toggle */}
        <div className="flex justify-center">
          <div
            role="tablist"
            aria-label="Setup Mode"
            className="relative inline-grid grid-cols-2 p-1 rounded-2xl border border-white/[0.08] bg-[#0c1219]/90 backdrop-blur-xl max-w-xl w-full sm:w-auto"
          >
            <div
              aria-hidden="true"
              className={`absolute top-1 bottom-1 w-[calc(50%-4px)] rounded-xl border border-neon-cyan/45 bg-neon-cyan/12 shadow-[0_0_18px_rgba(0,245,255,0.14)] transition-transform duration-300 ease-out ${
                activeMode === 'budget_midi' ? 'translate-x-[calc(100%+4px)]' : 'translate-x-0'
              }`}
            />

            <button
              type="button"
              role="tab"
              aria-selected={activeMode === 'full_setup'}
              data-mode-toggle="full_setup"
              onClick={() => handleModeSwitch('full_setup')}
              className={`relative z-10 px-2.5 sm:px-5 py-2 rounded-xl text-[11px] sm:text-sm font-semibold transition-colors cursor-pointer text-center leading-tight sm:whitespace-nowrap ${
                activeMode === 'full_setup' ? 'text-white' : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              {t.modeFull}
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeMode === 'budget_midi'}
              data-mode-toggle="budget_midi"
              onClick={() => handleModeSwitch('budget_midi')}
              className={`relative z-10 px-2.5 sm:px-5 py-2 rounded-xl text-[11px] sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer text-center leading-tight sm:whitespace-nowrap ${
                activeMode === 'budget_midi' ? 'text-white' : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              <span>{t.modeBudget}</span>
              <span className="hidden sm:inline-block px-1.5 py-0.5 rounded-full text-[9.5px] font-semibold bg-neon-cyan/15 border border-neon-cyan/35 text-neon-cyan">
                {t.bestForPc}
              </span>
            </button>
          </div>
        </div>

        {/* 3. Unified Full-Width Single-Screen Stage: Interactive SVG Map (~62%) + Inspector (~38%) */}
        {/* Fixed desktop min-height + top-pinned map prevents ANY vertical map shift when switching items */}
        <div
          id="studio-unified-stage"
          className="rounded-2xl border border-white/10 bg-[#0d1219]/80 backdrop-blur-xl overflow-hidden shadow-[0_18px_50px_rgba(0,0,0,0.45)] grid grid-cols-1 lg:grid-cols-[minmax(0,62%)_minmax(0,38%)] lg:min-h-[556px] items-stretch"
        >
          <div className="border-b lg:border-b-0 lg:border-r border-white/10 bg-[#090d14]/55 flex items-start lg:pt-12">
            <StudioMapBlueprint
              mode={activeMode}
              selectedNode={selectedNode}
              onSelectNode={handleSelectNode}
              language={lang}
            />
          </div>

          <aside
            id="studio-inspector-panel"
            className="p-5 sm:p-6 space-y-4 flex flex-col justify-start"
          >
            {/* A. ACOUSTIC UPRIGHT PIANO */}
            {selectedNode === 'acoustic' && (
              <div className="space-y-3.5">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-neon-cyan/10 border border-neon-cyan/25 flex items-center justify-center shrink-0">
                    <Piano className="w-4 h-4 text-neon-cyan" />
                  </div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-neon-cyan">
                    {t.acousticCategory}
                  </div>
                </div>

                <h2 className="font-display text-lg font-bold text-white leading-snug">
                  {t.acousticTitle}
                </h2>
                <p className="text-xs text-gray-300 leading-relaxed">{t.acousticIntro}</p>

                <div className="space-y-2 pt-0.5">
                  {t.acousticSteps.map((step) => (
                    <div
                      key={step.title}
                      className="rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2.5 space-y-0.5"
                    >
                      <div className="text-xs font-semibold text-white">{step.title}</div>
                      <p className="text-[11.5px] text-gray-400 leading-snug">{step.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* B. EARMASTER */}
            {selectedNode === 'earmaster' && earMasterItem && (
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-neon-cyan/10 border border-neon-cyan/25 flex items-center justify-center shrink-0">
                    <Music2 className="w-4 h-4 text-neon-cyan" />
                  </div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-neon-cyan">
                    {earMasterItem.categoryLabel[lang]}
                  </div>
                </div>

                <a
                  href={buildGoUrl(earMasterItem.goSlug || 'earmaster', 'map_inspector')}
                  target="_blank"
                  rel="noopener noreferrer sponsored"
                  className="block font-display text-lg font-bold text-white hover:text-neon-cyan transition-colors leading-snug"
                >
                  {earMasterItem.anchorTitle || earMasterItem.title}
                </a>

                <p className="text-xs sm:text-sm text-gray-300 leading-relaxed">
                  {earMasterItem.note[lang]}
                </p>

                <div className="pt-2 border-t border-white/[0.08]">
                  {renderActionPills(earMasterItem, 'map_inspector')}
                </div>
              </div>
            )}

            {/* C. SOFTWARE & VSTS */}
            {selectedNode === 'software' && (
              <div className="space-y-3.5">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-neon-cyan/10 border border-neon-cyan/25 flex items-center justify-center shrink-0">
                    <Sliders className="w-4 h-4 text-neon-cyan" />
                  </div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-neon-cyan">
                    {t.softwareCategory}
                  </div>
                </div>

                <div className="space-y-2.5">
                  {softwareItems.map((sw) => {
                    const priceText =
                      sw.priceType === 'free'
                        ? t.freeLabel
                        : sw.priceType === 'paid_keysight'
                          ? t.keysightPriceLabel
                          : null;
                    return (
                      <div
                        key={sw.slug}
                        className="rounded-xl border border-white/[0.08] bg-white/[0.025] p-3 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-sm font-bold text-white">{sw.title}</span>
                          {priceText && (
                            <span className="text-[11px] font-medium text-gray-400 whitespace-nowrap">
                              {priceText}
                            </span>
                          )}
                        </div>
                        <p className="text-[11.5px] text-gray-400 leading-snug">
                          {sw.note[lang]}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* D. HARDWARE / CABLES INSPECTOR */}
            {inspectedHardwareItem && (
              <div className="space-y-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-neon-cyan/10 border border-neon-cyan/25 flex items-center justify-center shrink-0">
                    {renderIcon(inspectedHardwareItem.icon)}
                  </div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-neon-cyan truncate">
                    {inspectedHardwareItem.categoryLabel[lang]}
                  </div>
                </div>

                <div className="space-y-1">
                  {inspectedHardwareItem.ownedModel && (
                    <div className="flex flex-wrap items-center gap-1.5 text-[11.5px] text-gray-400">
                      <span>{t.myDeskLabel}</span>
                      <span className="text-gray-300 font-medium">{inspectedHardwareItem.ownedModel}</span>
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-white/[0.04] border border-white/[0.08] text-gray-500">
                        {t.discontinuedTag}
                      </span>
                    </div>
                  )}
                  <h2 className="font-display text-lg font-bold text-white leading-snug">
                    {inspectedHardwareItem.title}
                  </h2>
                </div>

                <p className="text-xs sm:text-sm text-gray-300 leading-relaxed">
                  {inspectedHardwareItem.note[lang]}
                </p>

                {inspectedHardwareItem.connectedTo && inspectedHardwareItem.connectedTo.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    <span className="text-[10.5px] uppercase tracking-wider text-gray-500 font-semibold mr-1">
                      {t.connectedToLabel}
                    </span>
                    {inspectedHardwareItem.connectedTo
                      .map(normalizeConnectedNode)
                      .filter((targetNode) => !(activeMode === 'full_setup' && targetNode === 'pedal'))
                      .map((targetNode) => (
                        <button
                          key={targetNode}
                          type="button"
                          onClick={() => handleSelectNode(targetNode)}
                          className="px-2 py-1 rounded-lg text-[11px] font-medium border border-white/10 bg-white/[0.03] text-gray-300 hover:border-neon-cyan/50 hover:text-neon-cyan transition-colors cursor-pointer inline-flex items-center gap-1"
                        >
                          <ArrowRight className="w-3 h-3 text-neon-cyan" />
                          <span>{t.quickPills[targetNode]}</span>
                        </button>
                      ))}
                  </div>
                )}

                <div className="pt-2 border-t border-white/[0.08]">
                  {renderActionPills(inspectedHardwareItem, 'map_inspector')}
                </div>
              </div>
            )}
          </aside>
        </div>

        {/* 4. Single-Row Quick-Select Pill-Bar */}
        <div
          id="studio-quick-pills"
          aria-label="Studio Quick Select"
          className="flex flex-nowrap sm:flex-wrap items-center justify-start sm:justify-center gap-2 overflow-x-auto no-scrollbar pb-1"
        >
          {quickPillOrder.map((nodeId) => {
            const active = selectedNode === nodeId;
            return (
              <button
                key={nodeId}
                type="button"
                data-quick-pill={nodeId}
                aria-pressed={active}
                onClick={() => handleSelectNode(nodeId)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'border-neon-cyan/60 bg-neon-cyan/15 text-neon-cyan shadow-[0_0_16px_rgba(0,245,255,0.14)]'
                    : 'border-white/[0.08] bg-[#0c1219]/85 text-gray-300 hover:border-white/25 hover:text-white'
                }`}
              >
                {t.quickPills[nodeId]}
              </button>
            );
          })}
        </div>

        {/* Bottom Back Link */}
        <div className="flex items-center justify-center pt-1">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 hover:text-neon-cyan cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t.backHome}</span>
          </button>
        </div>

        {/* Transparency / Advertising Note at the very bottom */}
        <div id="studio-transparency-note" className="flex justify-center pt-1">
          <div className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-white/[0.07] bg-[#0c1219]/70 text-[11px] text-gray-500 max-w-4xl text-center">
            <Info className="w-3.5 h-3.5 text-neon-cyan/75 shrink-0" />
            <span>{t.disclosure}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
