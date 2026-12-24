import { ArrowLeft } from 'lucide-react';

interface RefundsProps {
  onBack: () => void;
  language: string;
}

export default function Refunds({ onBack, language }: RefundsProps) {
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
          {language === 'de' ? 'Erstattungsrichtlinie' : language === 'fr' ? 'Politique de Remboursement' : 'Refund Policy'}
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
            {language === 'de' ? '1. Ausschluss des Widerrufsrechts' : '1. Exclusion of the Right of Withdrawal'}
          </h2>
          <p>
            {language === 'de'
              ? 'Aufgrund der Beschaffenheit digitaler Produkte (Downloads wie Klaviernoten und MIDI-Dateien) erlischt dein Widerrufsrecht gemäß § 356 Abs. 5 BGB, sobald der Download oder die Bereitstellung des digitalen Inhalts begonnen hat. Mit dem Kauf stimmst du ausdrücklich der sofortigen Ausführung des Vertrages zu und bestätigst deine Kenntnisnahme, dass du dadurch dein gesetzliches Widerrufsrecht verlierst.'
              : 'Due to the nature of digital products (downloads such as sheet music and MIDI files), your right of withdrawal expires under EU consumer laws once the download or delivery of the digital content has started. By completing a purchase, you agree to the immediate performance of the contract and acknowledge that you lose your right of withdrawal.'}
          </p>
        </div>

        <div>
          <h2 className="font-display mb-3 border-l-2 border-gold pl-3 text-[22px] font-medium text-ivory">
            {language === 'de' ? '2. Wann Rückerstattungen gewährt werden' : '2. Eligible Refund Conditions'}
          </h2>
          <p className="mb-3">
            {language === 'de'
              ? 'Wir bieten Rückerstattungen in den folgenden Ausnahmefällen an:'
              : 'We may issue a refund under the following exceptional circumstances:'}
          </p>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              {language === 'de'
                ? 'Doppelter Kauf: Wenn du denselben Song versehentlich mehrfach erworben hast.'
                : 'Duplicate purchase: If you accidentally purchased the same song multiple times.'}
            </li>
            <li>
              {language === 'de'
                ? 'Beschädigte oder falsche Dateien: Wenn einzelne gelieferte Dateien (PDF, MIDI oder Übungsvideos) beschädigt sind oder das falsche Arrangement enthalten und wir dir das korrekte Produkt nicht innerhalb von 48 Stunden bereitstellen können.'
                : 'Damaged or incorrect files: If any delivered files (PDF, MIDI, or practice videos) are corrupted or contain the wrong arrangement, and we cannot deliver a functional copy within 48 hours.'}
            </li>
          </ul>
        </div>

        <div>
          <h2 className="font-display mb-3 border-l-2 border-steel pl-3 text-[22px] font-medium text-ivory">
            {language === 'de' ? '3. Beantragung einer Erstattung' : '3. How to Request a Refund'}
          </h2>
          <p>
            {language === 'de' ? (
              <>
                Um eine Rückerstattung zu beantragen, wende dich bitte unter Angabe deiner Bestell- und Transaktionsnummer an{' '}
                <a href="mailto:info@meloscribe.dev" className="text-gold hover:underline">
                  info@meloscribe.dev
                </a>
                . Wir prüfen alle berechtigten Erstattungsanträge zeitnah und führen die Rückzahlung über unseren Zahlungsdienstleister Stripe durch.
              </>
            ) : (
              <>
                To request a refund, please contact us at{' '}
                <a href="mailto:info@meloscribe.dev" className="text-gold hover:underline">
                  info@meloscribe.dev
                </a>{' '}
                with your order and transaction reference. We process all eligible refund requests promptly and execute returns via our payment provider Stripe.
              </>
            )}
          </p>
        </div>

        <div>
          <h2 className="font-display mb-3 border-l-2 border-gold pl-3 text-[22px] font-medium text-ivory">
            {language === 'de' ? '4. Missbrauch von Erstattungen' : '4. Abuse Prevention'}
          </h2>
          <p>
            {language === 'de'
              ? 'Wir behalten uns das Recht vor, Rückerstattungsanträge abzulehnen, wenn Anzeichen für Missbrauch vorliegen (z. B. wiederholtes Anfordern von Erstattungen nach erfolgreichem Download).'
              : 'We reserve the right to decline refund requests if there is evidence of abuse (e.g. repeatedly requesting refunds after downloading the arrangements).'}
          </p>
        </div>
      </div>
    </div>
  );
}
