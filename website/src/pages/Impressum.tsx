import { ArrowLeft, Mail } from 'lucide-react';

interface ImpressumProps {
  onBack: () => void;
  language: string;
}

export default function Impressum({ onBack, language }: ImpressumProps) {
  const backLabel =
    language === 'de'
      ? 'Zurück'
      : language === 'es'
      ? 'Volver'
      : language === 'fr'
      ? 'Retour'
      : language === 'it'
      ? 'Indietro'
      : 'Back';

  return (
    <div className="min-h-screen bg-[#121315] text-[#ECE7DD] py-16 sm:py-24 px-4 sm:px-6 lg:px-8 relative overflow-x-hidden">
      <div className="max-w-3xl mx-auto relative z-10">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm text-[#9A968F] hover:text-[#ECE7DD] transition-colors mb-12 group focus:outline-none"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          <span>{backLabel}</span>
        </button>

        <div className="border-b border-white/[0.08] pb-8 mb-10">
          <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#84807A] mb-3">
            {language === 'de' ? 'Rechtliches' : language === 'es' ? 'Legal' : language === 'fr' ? 'Mentions' : language === 'it' ? 'Note legali' : 'Legal'}
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-medium tracking-[-0.02em] text-[#ECE7DD] mb-3">
            {language === 'de' ? 'Impressum' : language === 'es' ? 'Aviso Legal' : language === 'fr' ? 'Mentions Légales' : language === 'it' ? 'Note Legali' : 'Imprint / Legal Notice'}
          </h1>
          <p className="text-[#9A968F] text-sm">
            {language === 'de'
              ? 'Angaben gemäß § 5 DDG'
              : language === 'es'
              ? 'Información conforme al art. 5 de la Ley de Servicios Digitales alemana (DDG)'
              : language === 'fr'
              ? "Informations conformément à l'art. 5 de la loi allemande sur les services numériques (DDG)"
              : 'Information provided according to Sec. 5 German Digital Services Act (DDG)'}
          </p>
        </div>

        <div className="bg-[#181A1D] border border-white/[0.08] rounded-[6px] p-7 sm:p-10">
          <div className="space-y-8 text-[#9A968F] leading-relaxed text-[15px]">
            <div>
              <h2 className="text-xl font-display font-medium text-[#ECE7DD] mb-3 border-l-2 border-[#4E6E8E] pl-3.5">
                {language === 'de' ? 'Betreiber der Website' : language === 'es' ? 'Operador del Sitio Web' : language === 'fr' ? 'Exploitant du Site' : 'Website Operator'}
              </h2>
              <div className="space-y-1 pl-4">
                <p className="font-medium text-[#ECE7DD]">Tobias Baumann</p>
                <p>Wolfgelts 10</p>
                <p>88353 Kißlegg</p>
                <p>{language === 'de' ? 'Deutschland' : language === 'es' ? 'Alemania' : language === 'fr' ? 'Allemagne' : 'Germany'}</p>
              </div>
            </div>

            <div className="border-t border-white/[0.06] pt-7">
              <h2 className="text-xl font-display font-medium text-[#ECE7DD] mb-3 border-l-2 border-[#C4A46D] pl-3.5">
                {language === 'de' ? 'Kontakt' : language === 'es' ? 'Contacto' : language === 'fr' ? 'Contact' : 'Contact Information'}
              </h2>
              <div className="space-y-2 pl-4">
                <p className="flex items-center gap-2.5">
                  <Mail className="w-4 h-4 text-[#C4A46D]" />
                  <span>
                    Email:{' '}
                    <a href="mailto:info@meloscribe.dev" className="text-[#ECE7DD] hover:text-[#C4A46D] transition-colors underline underline-offset-4 decoration-white/20">
                      info@meloscribe.dev
                    </a>
                  </span>
                </p>
              </div>
            </div>

            <div className="border-t border-white/[0.06] pt-7">
              <h2 className="text-xl font-display font-medium text-[#ECE7DD] mb-3 border-l-2 border-[#4E6E8E] pl-3.5">
                {language === 'de' ? 'Umsatzsteuer' : language === 'es' ? 'Impuesto sobre el valor añadido' : language === 'fr' ? 'Taxe sur la valeur ajoutée' : 'VAT / Tax Information'}
              </h2>
              <p className="text-sm pl-4">
                {language === 'de'
                  ? 'Umsatzsteuer-Identifikationsnummer gemäß § 27 a UStG: Entfällt (Kleinunternehmerregelung gemäß § 19 UStG).'
                  : language === 'es'
                  ? 'NIF-IVA según art. 27 a UStG: No aplicable (régimen de pequeñas empresas según art. 19 UStG de la legislación alemana).'
                  : language === 'fr'
                  ? "Numéro de TVA intracommunautaire selon l'art. 27 a UStG: Non applicable (régime des petites entreprises selon l'art. 19 UStG de la législation allemande)."
                  : 'VAT identification number according to Sec. 27 a German VAT Act: Not applicable (small business regulation according to Sec. 19 German VAT Act).'}
              </p>
            </div>

            <div className="border-t border-white/[0.06] pt-7">
              <h2 className="text-xl font-display font-medium text-[#ECE7DD] mb-3 border-l-2 border-[#C4A46D] pl-3.5">
                {language === 'de' ? 'Redaktionell verantwortlich' : language === 'es' ? 'Responsable editorial' : language === 'fr' ? 'Responsable éditorial' : 'Editorial Responsibility'}
              </h2>
              <p className="text-sm pl-4">
                {language === 'de' ? (
                  <>Verantwortlich für redaktionelle Inhalte gemäß § 18 Abs. 2 MStV: Tobias Baumann, Wolfgelts 10, 88353 Kißlegg, Deutschland.</>
                ) : (
                  <>Responsible for editorial content according to Sec. 18 (2) German State Media Treaty (MStV): Tobias Baumann, Wolfgelts 10, 88353 Kißlegg, Germany.</>
                )}
              </p>
            </div>

            <div className="border-t border-white/[0.06] pt-7">
              <h2 className="text-xl font-display font-medium text-[#ECE7DD] mb-3 border-l-2 border-[#4E6E8E] pl-3.5">
                {language === 'de' ? 'Verbraucherstreitbeilegung' : language === 'es' ? 'Resolución de litigios de consumo' : language === 'fr' ? 'Règlement des litiges de consommation' : 'Consumer Dispute Resolution'}
              </h2>
              <p className="text-sm pl-4">
                {language === 'de'
                  ? 'Wir sind nicht bereit oder verpflichtet, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen.'
                  : language === 'es'
                  ? 'No estamos obligados ni dispuestos a participar en procedimientos de resolución de conflictos ante una junta arbitral de consumo.'
                  : language === 'fr'
                  ? "Nous ne sommes ni disposés ni obligés de participer à des procédures de règlement des litiges devant un conseil d'arbitrage des consommateurs."
                  : 'We are neither willing nor obligated to participate in dispute resolution proceedings before a consumer arbitration board.'}
              </p>
            </div>

            <div className="border-t border-white/[0.06] pt-7">
              <h2 className="text-xl font-display font-medium text-[#ECE7DD] mb-3 border-l-2 border-[#C4A46D] pl-3.5">
                {language === 'de' ? 'Haftungsausschluss' : language === 'es' ? 'Descargo de responsabilidad' : language === 'fr' ? 'Clause de non-responsabilité' : 'Disclaimer'}
              </h2>
              <div className="space-y-4 text-sm text-[#84807A] pl-4">
                <p>
                  {language === 'de'
                    ? 'Haftung für Inhalte: Die Inhalte unserer Seiten wurden mit größter Sorgfalt erstellt. Für die Richtigkeit, Vollständigkeit und Aktualität der Inhalte können wir jedoch keine Gewähr übernehmen.'
                    : language === 'es'
                    ? 'Responsabilidad por los contenidos: Los contenidos de nuestras páginas se han elaborado con el máximo esmero. Sin embargo, no podemos garantizar la exactitud, exhaustividad ni actualidad de los mismos.'
                    : language === 'fr'
                    ? "Responsabilité pour les contenus: Le contenu de nos pages a été créé avec le plus grand soin. Cependant, nous ne pouvons garantir l'exactitude, l'exhaustivité ou l'actualité des contenus."
                    : 'Liability for Contents: The contents of our pages were created with great care. However, we cannot assume any liability for the correctness, completeness and up-to-dateness of the contents.'}
                </p>
                <p>
                  {language === 'de'
                    ? 'Haftung für Links: Unser Angebot enthält Links zu externen Websites Dritter, auf deren Inhalte wir keinen Einfluss haben. Deshalb können wir für diese fremden Inhalte auch keine Gewähr übernehmen.'
                    : language === 'es'
                    ? 'Responsabilidad por enlaces: Nuestra oferta contiene enlaces a sitios web externos de terceros sobre cuyos contenidos no tenemos ninguna influencia. Por tanto, no podemos asumir responsabilidad por dichos contenidos externos.'
                    : language === 'fr'
                    ? "Responsabilité des liens: Notre offre contient des liens vers des sites web externes de tiers sur les contenus desquels nous n'avons aucune influence. C'est pourquoi nous déclinons toute responsabilité quant à ces contenus tiers."
                    : 'Liability for Links: Our offer contains links to external websites of third parties, on whose contents we have no influence. Therefore, we cannot assume any liability for these external contents.'}
                </p>
              </div>
            </div>

            <div className="border-t border-white/[0.06] pt-7">
              <h2 className="text-xl font-display font-medium text-[#ECE7DD] mb-3 border-l-2 border-[#4E6E8E] pl-3.5">
                {language === 'de' ? 'Audio-Nachweise' : language === 'es' ? 'Créditos de audio' : language === 'fr' ? 'Crédits audio' : 'Audio Credits'}
              </h2>
              <p className="text-sm text-[#84807A] pl-4">
                {language === 'de' ? (
                  <>
                    Das interaktive Klavier auf der Startseite nutzt Samples des Accurate-Salamander / Noct-Salamander Grand Piano (basierend auf dem Salamander Grand Piano V3 von Alexander Holm, remastered von Chisato Yamauchi), lizenziert unter{' '}
                    <a
                      href="https://creativecommons.org/licenses/by/3.0/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#9A968F] hover:text-[#C4A46D] underline underline-offset-4 transition-colors"
                    >
                      Creative Commons Attribution 3.0 (CC BY 3.0)
                    </a>
                    .
                  </>
                ) : language === 'es' ? (
                  <>
                    El piano interactivo de la página de inicio utiliza samples de Accurate-Salamander / Noct-Salamander Grand Piano (basados en Salamander Grand Piano V3 de Alexander Holm, remasterizados por Chisato Yamauchi), bajo licencia{' '}
                    <a
                      href="https://creativecommons.org/licenses/by/3.0/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#9A968F] hover:text-[#C4A46D] underline underline-offset-4 transition-colors"
                    >
                      Creative Commons Attribution 3.0 (CC BY 3.0)
                    </a>
                    .
                  </>
                ) : language === 'fr' ? (
                  <>
                    Le piano interactif de la page d&apos;accueil utilise des échantillons de l&apos;Accurate-Salamander / Noct-Salamander Grand Piano (basé sur le Salamander Grand Piano V3 d&apos;Alexander Holm, remasterisé par Chisato Yamauchi), sous licence{' '}
                    <a
                      href="https://creativecommons.org/licenses/by/3.0/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#9A968F] hover:text-[#C4A46D] underline underline-offset-4 transition-colors"
                    >
                      Creative Commons Attribution 3.0 (CC BY 3.0)
                    </a>
                    .
                  </>
                ) : (
                  <>
                    The interactive piano on the homepage uses Accurate-Salamander / Noct-Salamander Grand Piano samples (based on Salamander Grand Piano V3 by Alexander Holm, remastered by Chisato Yamauchi), licensed under{' '}
                    <a
                      href="https://creativecommons.org/licenses/by/3.0/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#9A968F] hover:text-[#C4A46D] underline underline-offset-4 transition-colors"
                    >
                      Creative Commons Attribution 3.0 (CC BY 3.0)
                    </a>
                    .
                  </>
                )}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
