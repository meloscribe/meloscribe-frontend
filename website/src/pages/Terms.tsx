import { ArrowLeft } from 'lucide-react';

interface TermsProps {
  onBack: () => void;
  language: string;
}

export default function Terms({ onBack, language }: TermsProps) {
  return (
    <div className="mx-auto min-h-[75vh] max-w-3xl px-5 py-12 sm:px-8 sm:py-16">
      <button
        type="button"
        onClick={onBack}
        className="mb-10 inline-flex cursor-pointer items-center gap-2 text-[12.5px] text-muted transition-colors hover:text-ivory"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>{language === 'de' ? 'Zurück' : language === 'fr' ? 'Retour' : 'Back'}</span>
      </button>

      <div className="mb-8 border-b pb-6" style={{ borderColor: 'var(--ms-hairline)' }}>
        <h1 className="font-display text-[38px] font-medium text-ivory sm:text-[46px]">
          {language === 'de' ? 'Nutzungsbedingungen' : language === 'fr' ? "Conditions d'Utilisation" : 'Terms of Service'}
        </h1>
        <p className="mt-2 text-[12.5px] text-meta">
          {language === 'de' ? 'Zuletzt aktualisiert: 25. Juni 2026' : 'Last Updated: June 25, 2026'}
        </p>
      </div>

      <div
        className="space-y-8 rounded-card border bg-surface p-7 text-[13.5px] leading-relaxed text-muted sm:p-10"
        style={{ borderColor: 'var(--ms-hairline)' }}
      >
        <div>
          <h2 className="font-display mb-3 border-l-2 border-steel pl-3 text-[22px] font-medium text-ivory">
            {language === 'de' ? '1. Geltungsbereich und Allgemeines' : '1. Scope and General'}
          </h2>
          <p>
            {language === 'de'
              ? 'Diese Nutzungsbedingungen regeln die Nutzung der Website meloscribesheets.com und den Erwerb von digitalen Produkten (wie Klavierarrangements, Notenblätter und MIDI-Dateien). Betreiber der Website ist Tobias Baumann, Wolfgelts 10, 88353 Kißlegg, Deutschland.'
              : 'These Terms of Service govern the use of the website meloscribesheets.com and the purchase of digital products (such as piano arrangements, sheet music, and MIDI files). The website operator is Tobias Baumann, Wolfgelts 10, 88353 Kißlegg, Germany.'}
          </p>
        </div>

        <div>
          <h2 className="font-display mb-3 border-l-2 border-gold pl-3 text-[22px] font-medium text-ivory">
            {language === 'de' ? '2. Zahlungsabwicklung (Stripe)' : '2. Payment Processing (Stripe)'}
          </h2>
          <p>
            {language === 'de'
              ? 'Die Zahlungsabwicklung für Käufe auf meloscribesheets.com erfolgt sicher über unseren Zahlungsdienstleister Stripe. Sämtliche Transaktions- und Zahlungsdaten werden direkt über verschlüsselte, PCI-DSS-zertifizierte Verbindungen verarbeitet. Mit der Durchführung einer Zahlung stimmst du den Nutzungsbedingungen von meloscribe sowie der Zahlungsabwicklung über Stripe zu.'
              : 'Payment processing for purchases on meloscribesheets.com is conducted securely via our payment provider Stripe. All transaction and payment data are handled directly through encrypted, PCI-DSS certified connections. By completing a payment, you agree to these Terms of Service and payment processing via Stripe.'}
          </p>
        </div>

        <div>
          <h2 className="font-display mb-3 border-l-2 border-steel pl-3 text-[22px] font-medium text-ivory">
            {language === 'de' ? '3. Digitale Produkte und Nutzungsrechte' : '3. Digital Products and Usage Rights'}
          </h2>
          <p>
            {language === 'de'
              ? 'Alle bereitgestellten Produkte sind rein digitale Downloads (PDF-Noten, MIDI-Dateien, Übungsvideos sowie Zugang zum interaktiven Practice Studio). Nach erfolgreicher Zahlung erhältst du deinen persönlichen Download- und Studio-Zugang. Wir gewähren dir eine nicht-exklusive, nicht-übertragbare Lizenz zur persönlichen, nicht-kommerziellen Nutzung der Noten und Musikdateien. Das Teilen, Hochladen oder Weiterverkaufen der Dateien ist ausdrücklich untersagt. Urheberrechtlich lizenzierte Arrangements werden extern über Hal Leonards Plattformen Sheet Music Direct bzw. Sheet Music Plus zu deren jeweiligen Bedingungen und regionalen Preisen vertrieben.'
              : 'All products provided are purely digital downloads (PDF sheet music, MIDI files, practice videos, and access to the interactive Practice Studio). After successful payment, you receive your personal download and studio access. We grant you a non-exclusive, non-transferable license for personal, non-commercial use of the sheet music and files. Sharing, uploading, or reselling the files is strictly prohibited. Copyright-licensed arrangements are sold externally through Hal Leonard\'s Sheet Music Direct / Sheet Music Plus under their respective terms and regional pricing.'}
          </p>
        </div>

        <div>
          <h2 className="font-display mb-3 border-l-2 border-gold pl-3 text-[22px] font-medium text-ivory">
            {language === 'de' ? '4. Urheberrecht und Eigentum' : '4. Copyright and Intellectual Property'}
          </h2>
          <p>
            {language === 'de'
              ? 'Sämtliche Klavierarrangements und Design-Assets auf meloscribesheets.com sind urheberrechtlich geschützt. Die Rechte an den Arrangements liegen bei meloscribe. Das Eigentum an den zugrundeliegenden Songs verbleibt bei den jeweiligen Rechteinhabern.'
              : 'All piano arrangements and design assets on meloscribesheets.com are protected by copyright. The rights to the arrangements belong to meloscribe. Ownership of the underlying musical works remains with the respective copyright holders.'}
          </p>
        </div>

        <div>
          <h2 className="font-display mb-3 border-l-2 border-steel pl-3 text-[22px] font-medium text-ivory">
            {language === 'de' ? '5. Gewährleistung' : '5. Limitation of Liability'}
          </h2>
          <p>
            {language === 'de'
              ? 'Wir sind bestrebt, die Richtigkeit und Qualität unserer Klaviernoten zu gewährleisten. Da es sich um digitale Güter handelt, erfolgt die Bereitstellung ohne Mängelgewähr. Haftung für Schäden, die aus der Nutzung der Website oder fehlerhafter Downloads entstehen, wird soweit gesetzlich zulässig ausgeschlossen.'
              : 'We strive to maintain high accuracy and quality of our piano arrangements. Since these are digital goods, they are provided "as is". To the fullest extent permitted by law, liability for any damages arising out of the use of the website or downloads is excluded.'}
          </p>
        </div>
      </div>
    </div>
  );
}
