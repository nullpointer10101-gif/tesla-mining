import React from 'react';

export type LanguageCode =
  | 'en'
  | 'ru'
  | 'ar'
  | 'de'
  | 'it'
  | 'nl'
  | 'pl'
  | 'fr'
  | 'es'
  | 'id'
  | 'tr'
  | 'pt';

interface FlagIconProps {
  code: LanguageCode;
  className?: string;
  size?: number;
}

export const FlagIcon: React.FC<FlagIconProps> = ({ code, className = '', size = 26 }) => {
  const s = size;
  const r = s / 2;

  switch (code) {
    // 🇬🇧 United Kingdom
    case 'en':
      return (
        <svg
          width={s}
          height={s}
          viewBox="0 0 32 32"
          className={`rounded-full shrink-0 shadow-sm ${className}`}
        >
          <clipPath id="circle-gb">
            <circle cx="16" cy="16" r="16" />
          </clipPath>
          <g clipPath="url(#circle-gb)">
            <path d="M0 0h32v32H0z" fill="#012169" />
            <path d="M0 0l32 32m0-32L0 32" stroke="#fff" strokeWidth="5.5" />
            <path d="M0 0l32 32m0-32L0 32" stroke="#C8102E" strokeWidth="2.5" />
            <path d="M16 0v32M0 16h32" stroke="#fff" strokeWidth="8" />
            <path d="M16 0v32M0 16h32" stroke="#C8102E" strokeWidth="4.8" />
          </g>
        </svg>
      );

    // 🇷🇺 Russia
    case 'ru':
      return (
        <svg
          width={s}
          height={s}
          viewBox="0 0 32 32"
          className={`rounded-full shrink-0 shadow-sm ${className}`}
        >
          <clipPath id="circle-ru">
            <circle cx="16" cy="16" r="16" />
          </clipPath>
          <g clipPath="url(#circle-ru)">
            <path d="M0 0h32v10.67H0z" fill="#ffffff" />
            <path d="M0 10.67h32v10.66H0z" fill="#0039a6" />
            <path d="M0 21.33h32v10.67H0z" fill="#d52b1e" />
          </g>
        </svg>
      );

    // 🇩🇪 Germany
    case 'de':
      return (
        <svg
          width={s}
          height={s}
          viewBox="0 0 32 32"
          className={`rounded-full shrink-0 shadow-sm ${className}`}
        >
          <clipPath id="circle-de">
            <circle cx="16" cy="16" r="16" />
          </clipPath>
          <g clipPath="url(#circle-de)">
            <path d="M0 0h32v10.67H0z" fill="#000000" />
            <path d="M0 10.67h32v10.66H0z" fill="#dd0000" />
            <path d="M0 21.33h32v10.67H0z" fill="#ffce00" />
          </g>
        </svg>
      );

    // 🇮🇹 Italy
    case 'it':
      return (
        <svg
          width={s}
          height={s}
          viewBox="0 0 32 32"
          className={`rounded-full shrink-0 shadow-sm ${className}`}
        >
          <clipPath id="circle-it">
            <circle cx="16" cy="16" r="16" />
          </clipPath>
          <g clipPath="url(#circle-it)">
            <path d="M0 0h10.67v32H0z" fill="#009246" />
            <path d="M10.67 0h10.66v32H10.67z" fill="#ffffff" />
            <path d="M21.33 0h10.67v32H21.33z" fill="#ce2b37" />
          </g>
        </svg>
      );

    // 🇳🇱 Netherlands
    case 'nl':
      return (
        <svg
          width={s}
          height={s}
          viewBox="0 0 32 32"
          className={`rounded-full shrink-0 shadow-sm ${className}`}
        >
          <clipPath id="circle-nl">
            <circle cx="16" cy="16" r="16" />
          </clipPath>
          <g clipPath="url(#circle-nl)">
            <path d="M0 0h32v10.67H0z" fill="#ae1c28" />
            <path d="M0 10.67h32v10.66H0z" fill="#ffffff" />
            <path d="M0 21.33h32v10.67H0z" fill="#21468b" />
          </g>
        </svg>
      );

    // 🇵🇱 Poland
    case 'pl':
      return (
        <svg
          width={s}
          height={s}
          viewBox="0 0 32 32"
          className={`rounded-full shrink-0 shadow-sm ${className}`}
        >
          <clipPath id="circle-pl">
            <circle cx="16" cy="16" r="16" />
          </clipPath>
          <g clipPath="url(#circle-pl)">
            <path d="M0 0h32v16H0z" fill="#ffffff" />
            <path d="M0 16h32v16H0z" fill="#dc143c" />
          </g>
        </svg>
      );

    // 🇫🇷 France
    case 'fr':
      return (
        <svg
          width={s}
          height={s}
          viewBox="0 0 32 32"
          className={`rounded-full shrink-0 shadow-sm ${className}`}
        >
          <clipPath id="circle-fr">
            <circle cx="16" cy="16" r="16" />
          </clipPath>
          <g clipPath="url(#circle-fr)">
            <path d="M0 0h10.67v32H0z" fill="#002654" />
            <path d="M10.67 0h10.66v32H10.67z" fill="#ffffff" />
            <path d="M21.33 0h10.67v32H21.33z" fill="#ce1126" />
          </g>
        </svg>
      );

    // 🇪🇸 Spain
    case 'es':
      return (
        <svg
          width={s}
          height={s}
          viewBox="0 0 32 32"
          className={`rounded-full shrink-0 shadow-sm ${className}`}
        >
          <clipPath id="circle-es">
            <circle cx="16" cy="16" r="16" />
          </clipPath>
          <g clipPath="url(#circle-es)">
            <path d="M0 0h32v8H0z" fill="#aa151b" />
            <path d="M0 8h32v16H0z" fill="#f1bf00" />
            <path d="M0 24h32v8H0z" fill="#aa151b" />
            {/* Coat of arms silhouette */}
            <circle cx="9" cy="16" r="3.2" fill="#aa151b" opacity="0.8" />
          </g>
        </svg>
      );

    // 🇮🇩 Indonesia
    case 'id':
      return (
        <svg
          width={s}
          height={s}
          viewBox="0 0 32 32"
          className={`rounded-full shrink-0 shadow-sm ${className}`}
        >
          <clipPath id="circle-id">
            <circle cx="16" cy="16" r="16" />
          </clipPath>
          <g clipPath="url(#circle-id)">
            <path d="M0 0h32v16H0z" fill="#ce1126" />
            <path d="M0 16h32v16H0z" fill="#ffffff" />
          </g>
        </svg>
      );

    // 🇹🇷 Turkey
    case 'tr':
      return (
        <svg
          width={s}
          height={s}
          viewBox="0 0 32 32"
          className={`rounded-full shrink-0 shadow-sm ${className}`}
        >
          <clipPath id="circle-tr">
            <circle cx="16" cy="16" r="16" />
          </clipPath>
          <g clipPath="url(#circle-tr)">
            <path d="M0 0h32v32H0z" fill="#e30a17" />
            {/* Crescent */}
            <circle cx="13" cy="16" r="7.5" fill="#ffffff" />
            <circle cx="15" cy="16" r="6" fill="#e30a17" />
            {/* Star */}
            <polygon
              points="20.5,13.8 21.6,15.5 23.5,15.2 22.3,16.8 23.2,18.5 21.3,18 20.2,19.6 19.8,17.7 18,17.2 19.6,16.1"
              fill="#ffffff"
            />
          </g>
        </svg>
      );

    // 🇧🇷 Brazil
    case 'pt':
      return (
        <svg
          width={s}
          height={s}
          viewBox="0 0 32 32"
          className={`rounded-full shrink-0 shadow-sm ${className}`}
        >
          <clipPath id="circle-br">
            <circle cx="16" cy="16" r="16" />
          </clipPath>
          <g clipPath="url(#circle-br)">
            <path d="M0 0h32v32H0z" fill="#009739" />
            {/* Yellow rhombus */}
            <polygon points="16,4.5 28.5,16 16,27.5 3.5,16" fill="#fedd00" />
            {/* Blue disc */}
            <circle cx="16" cy="16" r="6" fill="#012169" />
            {/* White arch */}
            <path
              d="M10.8 17.2 C12.5 15.2 19.5 15.2 21.2 17.2"
              stroke="#ffffff"
              strokeWidth="1.2"
              fill="none"
            />
          </g>
        </svg>
      );

    // 🇦🇪 Arabic
    case 'ar':
      return (
        <svg
          width={s}
          height={s}
          viewBox="0 0 32 32"
          className={`rounded-full shrink-0 shadow-sm ${className}`}
        >
          <clipPath id="circle-ar">
            <circle cx="16" cy="16" r="16" />
          </clipPath>
          <g clipPath="url(#circle-ar)">
            <path d="M0 0h32v10.67H0z" fill="#00732f" />
            <path d="M0 10.67h32v10.66H0z" fill="#ffffff" />
            <path d="M0 21.33h32v10.67H0z" fill="#000000" />
            <path d="M0 0h9v32H0z" fill="#ff0000" />
          </g>
        </svg>
      );

    default:
      return (
        <div
          style={{ width: s, height: s }}
          className={`rounded-full bg-slate-700 flex items-center justify-center text-[10px] font-bold text-white ${className}`}
        >
          🌐
        </div>
      );
  }
};
