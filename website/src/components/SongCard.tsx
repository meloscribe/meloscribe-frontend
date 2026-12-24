import { ArrowUpRight, Download, Play } from 'lucide-react';
import type { Song } from '../data/songs';

export type SongMood = 'standard' | 'minor_rewrite' | 'major_rewrite';

export function getSongMood(song: Pick<Song, 'theme' | 'title'>): SongMood {
  if (
    song.theme === 'major_to_minor' ||
    song.theme === 'minor_rewrite' ||
    /\bin minor\b|\(minor\)|\bin moll\b/i.test(song.title || '')
  ) {
    return 'minor_rewrite';
  }
  if (
    song.theme === 'minor_to_major' ||
    song.theme === 'major_rewrite' ||
    /\bin major\b|\(major\)|\bin dur\b/i.test(song.title || '')
  ) {
    return 'major_rewrite';
  }
  return 'standard';
}

interface SongCardProps {
  song: Song;
  href: string;
  difficultyLabel: string;
  trendingLabel: string;
  unavailableLabel: string;
  freeLabel: string;
  arrangeMeLabel: string;
  minorRewriteLabel: string;
  majorRewriteLabel: string;
  isFree: boolean;
  isArrangeMe: boolean;
  isPaymentsDisabled: boolean;
  isPlaying: boolean;
  onOpen: (song: Song) => void;
  onToggleAudioPreview: (song: Song) => void;
  className?: string;
}

const STEEL_BTN_BORDER = 'rgba(78, 110, 142, 0.48)';
const GOLD_BTN_BORDER = 'rgba(196, 164, 109, 0.40)';
const MINOR_BTN_BORDER = 'rgba(196, 76, 84, 0.44)';
const MAJOR_BTN_BORDER = 'rgba(134, 184, 152, 0.42)';

export default function SongCard({
  song,
  href,
  difficultyLabel,
  trendingLabel,
  unavailableLabel,
  freeLabel,
  arrangeMeLabel,
  minorRewriteLabel,
  majorRewriteLabel,
  isFree,
  isArrangeMe,
  isPaymentsDisabled,
  isPlaying,
  onOpen,
  onToggleAudioPreview,
  className = '',
}: SongCardProps) {
  const mood = getSongMood(song);
  const isMinor = mood === 'minor_rewrite';
  const isMajor = mood === 'major_rewrite';

  const restBorder = isMinor
    ? 'rgba(176, 52, 62, 0.28)'
    : isMajor
      ? 'rgba(112, 184, 140, 0.26)'
      : 'var(--ms-hairline)';
  const hoverBorder = isMinor
    ? 'rgba(196, 76, 84, 0.54)'
    : isMajor
      ? 'rgba(134, 184, 152, 0.52)'
      : 'rgba(78, 110, 142, 0.38)';

  const previewSrc = song.sheetPreviewImage || song.coverImage;
  const isSheetPreview = Boolean(song.sheetPreviewImage);
  const displayTitle =
    isMinor || isMajor
      ? song.title
          .replace(/\s*\((?:in\s+)?(?:minor|major|moll|dur)\)\s*$/i, '')
          .replace(/,?\s*but\s+it'?s\s+in\s+(?:minor|major)\s*$/i, '')
          .trim()
      : song.title;
  const isCleanCover = Boolean(
    !isSheetPreview && song.coverImage && (song.coverImage.includes('_clean') || song.coverImage.includes('-clean'))
  );

  const playRestBorder = isMinor
    ? 'rgba(196, 76, 84, 0.36)'
    : isMajor
      ? 'rgba(134, 184, 152, 0.36)'
      : 'rgba(236, 231, 221, 0.14)';
  const playRestColor = isMinor ? '#D88D92' : isMajor ? '#9CC8AC' : '#ECE7DD';

  const ctaRestStyle = isPaymentsDisabled
    ? {
        borderColor: 'var(--ms-hairline)',
        background: 'var(--ms-sunken)',
        color: 'var(--ms-text-meta)',
        cursor: 'not-allowed' as const,
      }
    : isMinor
      ? {
          borderColor: MINOR_BTN_BORDER,
          color: '#D88D92',
          cursor: 'pointer' as const,
        }
      : isMajor
        ? {
            borderColor: MAJOR_BTN_BORDER,
            color: '#9CC8AC',
            cursor: 'pointer' as const,
          }
        : isFree
          ? {
              borderColor: STEEL_BTN_BORDER,
              color: '#92B0CE',
              cursor: 'pointer' as const,
            }
          : {
              borderColor: GOLD_BTN_BORDER,
              color: '#D4BA8A',
              cursor: 'pointer' as const,
            };

  return (
    <article
      className={`group flex h-full flex-col overflow-hidden rounded-card border bg-surface transition-colors duration-200 hover:bg-surface-hover ${className}`}
      style={{ borderColor: restBorder }}
      onMouseEnter={(e) => {
        e.currentTarget.style.borderColor = hoverBorder;
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.borderColor = restBorder;
      }}
    >
      {/* Upper 16:10 preview slot */}
      <div
        className="relative aspect-[16/10] w-full shrink-0 overflow-hidden border-b"
        style={{
          borderColor: 'var(--ms-hairline)',
          background: '#141518',
        }}
      >
        {/* Subtle matte two-tone ambient glow behind transparent sheet PNG (rewrite cards only) */}
        {(isMinor || isMajor) && (
          <div
            className="pointer-events-none absolute inset-0 z-0"
            aria-hidden="true"
            style={{
              background: isMinor
                ? 'radial-gradient(ellipse 68% 85% at 18% 55%, rgba(102, 122, 143, 0.24) 0%, transparent 72%), radial-gradient(ellipse 68% 85% at 84% 52%, rgba(176, 52, 62, 0.22) 0%, transparent 72%)'
                : 'radial-gradient(ellipse 68% 85% at 18% 55%, rgba(112, 184, 140, 0.20) 0%, transparent 72%), radial-gradient(ellipse 68% 85% at 84% 52%, rgba(226, 202, 120, 0.17) 0%, transparent 72%)',
            }}
          />
        )}

        <a
          href={href}
          aria-label={`${song.title} - ${song.artist}`}
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            e.preventDefault();
            if (!isPaymentsDisabled) onOpen(song);
          }}
          className={`relative z-[1] block h-full w-full focus:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-steel/70 ${
            isPaymentsDisabled ? 'cursor-not-allowed' : 'cursor-pointer'
          }`}
        >
          {previewSrc ? (
            <img
              src={previewSrc}
              alt={`${displayTitle} piano sheet music preview`}
              loading="lazy"
              className={
                isSheetPreview
                  ? 'h-full w-full object-cover object-top'
                  : 'h-full w-full object-cover object-center brightness-[0.98] contrast-[1.02] saturate-[0.88] transition-transform duration-500 ease-out group-hover:scale-[1.03]'
              }
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center p-5">
              <div
                className="flex aspect-[21/29.7] w-[38%] flex-col justify-center gap-[9%] rounded-badge border px-[12%]"
                style={{ borderColor: 'rgba(236, 231, 221, 0.10)', background: '#17191D' }}
              >
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="flex flex-col gap-[2px]">
                    {[0, 1, 2, 3, 4].map((j) => (
                      <div key={j} className="h-px w-full" style={{ background: 'rgba(236, 231, 221, 0.10)' }} />
                    ))}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Subtle matte vignette so sheet artwork blends cleanly into the card stage */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background: isSheetPreview
                ? 'linear-gradient(180deg, rgba(14,15,17,0.16) 0%, rgba(14,15,17,0.0) 20%, rgba(14,15,17,0.0) 76%, rgba(18,19,21,0.42) 100%)'
                : isCleanCover
                  ? 'linear-gradient(180deg, rgba(14,15,17,0.38) 0%, rgba(14,15,17,0.12) 45%, rgba(14,15,17,0.58) 100%)'
                  : 'linear-gradient(180deg, rgba(14,15,17,0.30) 0%, rgba(14,15,17,0.0) 50%, rgba(14,15,17,0.45) 100%)',
            }}
          />
        </a>

        {/* Calm top tags: text-only difficulty pill + exclusive gold dot on TRENDING */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-1 px-2 py-2 sm:gap-1.5 sm:px-3 sm:py-2.5">
          <span
            className="inline-flex max-w-full shrink-0 items-center whitespace-nowrap rounded-badge px-1.5 py-0.5 text-[8.5px] font-medium uppercase tracking-[0.09em] sm:px-2 sm:py-1 sm:text-[10px] sm:tracking-[0.11em]"
            style={{ background: 'rgba(14, 15, 17, 0.86)', color: '#B8B4AC' }}
          >
            {difficultyLabel}
          </span>

          {song.trending && (
            <span
              className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded-badge px-2 py-1 text-[10px] font-medium uppercase tracking-[0.10em] text-gold sm:inline-flex"
              style={{ background: 'rgba(14, 15, 17, 0.86)' }}
            >
              <span className="h-1 w-1 shrink-0 rounded-full bg-gold" aria-hidden="true" />
              {trendingLabel}
            </span>
          )}
        </div>

        {/* Compact mobile trending pill bottom-left */}
        {song.trending && (
          <span
            className="pointer-events-none absolute bottom-2 left-2 z-10 inline-flex items-center gap-1 whitespace-nowrap rounded-badge px-1.5 py-0.5 text-[8.5px] font-medium uppercase tracking-[0.09em] text-gold sm:hidden"
            style={{ background: 'rgba(14, 15, 17, 0.86)' }}
          >
            <span className="h-1 w-1 shrink-0 rounded-full bg-gold" aria-hidden="true" />
            {trendingLabel}
          </span>
        )}

        {/* Click/tap audio preview toggle (desktop & mobile) */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleAudioPreview(song);
          }}
          aria-label={isPlaying ? `Stop preview for ${song.title}` : `Play preview for ${song.title}`}
          title={isPlaying ? `Stop preview` : `Play audio preview`}
          className="absolute bottom-2 right-2.5 z-10 inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-badge border transition-colors duration-200 focus:outline-none focus-visible:ring-1 focus-visible:ring-steel/80 sm:bottom-2.5 sm:right-3 sm:h-7 sm:w-7"
          style={{
            background: isPlaying ? 'rgba(18, 19, 21, 0.94)' : 'rgba(14, 15, 17, 0.82)',
            borderColor: isPlaying
              ? isMinor
                ? 'rgba(196, 76, 84, 0.65)'
                : isMajor
                  ? 'rgba(134, 184, 152, 0.65)'
                  : 'rgba(196, 164, 109, 0.55)'
              : playRestBorder,
            color: isPlaying ? (isMinor ? '#E5A3A7' : isMajor ? '#A8D4B8' : '#D4BA8A') : playRestColor,
          }}
        >
          {isPlaying ? (
            <span className="inline-flex items-end gap-[2px]" aria-hidden="true">
              <span className="eq-bar eq-bar-1" />
              <span className="eq-bar eq-bar-2" />
              <span className="eq-bar eq-bar-3" />
            </span>
          ) : (
            <Play className="ml-[1px] h-2.5 w-2.5 fill-current sm:h-3 sm:w-3" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Lower solid card body */}
      <div className="flex flex-1 flex-col px-3 pb-3 pt-2.5 sm:px-5 sm:pb-5 sm:pt-4">
        <a
          href={href}
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            e.preventDefault();
            if (!isPaymentsDisabled) onOpen(song);
          }}
          className="flex flex-1 flex-col justify-center py-1.5 text-center focus:outline-none focus-visible:ring-1 focus-visible:ring-steel/70 rounded-[3px] sm:py-3"
        >
          <h3 className="font-display line-clamp-2 text-[19px] font-medium leading-[1.15] text-ivory sm:text-[23px]">
            {displayTitle}
          </h3>
          <p className="mt-1 truncate text-[11px] leading-snug text-muted sm:mt-1.5 sm:text-[12.5px]">
            <span>{song.artist}</span>
            {isMinor && (
              <span className="whitespace-nowrap text-[#C4635B]"> · {minorRewriteLabel}</span>
            )}
            {isMajor && (
              <span className="whitespace-nowrap text-[#86B898]"> · {majorRewriteLabel}</span>
            )}
          </p>
        </a>

        <div className="mt-auto pt-2 sm:pt-3">
          <div className="mb-2.5 h-px w-full sm:mb-3.5" style={{ background: 'var(--ms-hairline)' }} />
          <button
            type="button"
            onClick={() => !isPaymentsDisabled && onOpen(song)}
            disabled={isPaymentsDisabled}
            tabIndex={isPaymentsDisabled ? -1 : 0}
            className="tnum inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-btn border text-[12px] font-medium transition-colors duration-200 focus:outline-none focus-visible:ring-1 focus-visible:ring-steel/70 sm:h-10 sm:gap-2 sm:text-[13px]"
            style={ctaRestStyle}
            onMouseEnter={(e) => {
              if (isPaymentsDisabled) return;
              if (isMinor) {
                e.currentTarget.style.background = '#9E3A42';
                e.currentTarget.style.color = '#ECE7DD';
              } else if (isMajor) {
                e.currentTarget.style.background = '#59966E';
                e.currentTarget.style.color = '#121315';
              } else if (isFree) {
                e.currentTarget.style.background = '#4E6E8E';
                e.currentTarget.style.color = '#ECE7DD';
              } else {
                e.currentTarget.style.background = '#C4A46D';
                e.currentTarget.style.color = '#121315';
              }
            }}
            onMouseLeave={(e) => {
              if (isPaymentsDisabled) return;
              e.currentTarget.style.background = 'transparent';
              e.currentTarget.style.color = isMinor
                ? '#D88D92'
                : isMajor
                  ? '#9CC8AC'
                  : isFree
                    ? '#92B0CE'
                    : '#D4BA8A';
            }}
          >
            {isPaymentsDisabled ? (
              <span className="truncate px-2">{unavailableLabel}</span>
            ) : isArrangeMe ? (
              <>
                <span className="truncate text-[11.5px] sm:text-[12.5px]">{arrangeMeLabel}</span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0" strokeWidth={1.9} />
              </>
            ) : isFree ? (
              <>
                <span>{freeLabel}</span>
                <Download className="h-3.5 w-3.5 shrink-0" strokeWidth={1.9} />
              </>
            ) : (
              <span>{song.price}</span>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
