import { useState } from 'react';
import { ZoomIn, ZoomOut, ImageOff } from 'lucide-react';
import type { ImagingKey, Language } from '../types/medsim';
import { IMAGING_ASSETS } from '../data/medicalCatalog';
import { getT } from '../i18n/translations';

interface ImagingViewerProps {
  imagingKey: ImagingKey;
  title: string;
  finding?: string;
  language: Language;
}

export function ImagingViewer({ imagingKey, title, finding, language }: ImagingViewerProps) {
  const t = getT(language);
  const [zoom, setZoom] = useState(1);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(110);
  const [failed, setFailed] = useState(false);

  if (imagingKey === 'none') return null;

  const asset = IMAGING_ASSETS[imagingKey];

  return (
    <div className="rounded-lg border border-slate-200 bg-white overflow-hidden dark:border-slate-700 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</h4>
          <p className="text-xs text-amber-700 dark:text-amber-400 mt-0.5">{t.imagingReferenceNotice}</p>
        </div>

        <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
          <label className="hidden sm:flex items-center gap-2 whitespace-nowrap">
            <span>{language === 'tr' ? 'Parlaklık' : 'Parlaqlıq'}</span>
            <input
              type="range"
              min={70}
              max={150}
              value={brightness}
              onChange={(e) => setBrightness(Number(e.target.value))}
              className="w-20 accent-[#0D5AA6]"
            />
          </label>
          <label className="hidden sm:flex items-center gap-2 whitespace-nowrap">
            <span>{language === 'tr' ? 'Kontrast' : 'Kontrast'}</span>
            <input
              type="range"
              min={80}
              max={160}
              value={contrast}
              onChange={(e) => setContrast(Number(e.target.value))}
              className="w-20 accent-[#0D5AA6]"
            />
          </label>
          <button
            type="button"
            aria-label="Zoom out"
            onClick={() => setZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))))}
            className="p-1.5 rounded border border-slate-200 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800 cursor-pointer"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="font-mono tabular-nums w-10 text-center">{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            aria-label="Zoom in"
            onClick={() => setZoom((z) => Math.min(2, Number((z + 0.25).toFixed(2))))}
            className="p-1.5 rounded border border-slate-200 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800 cursor-pointer"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="bg-black flex items-center justify-center overflow-hidden min-h-[260px] max-h-[420px]">
        {failed ? (
          <div className="flex flex-col items-center justify-center gap-2 py-12 px-6 text-slate-400">
            <ImageOff className="w-8 h-8" />
            <p className="text-sm text-center">{asset.alt[language]}</p>
          </div>
        ) : (
          <img
            src={asset.path}
            alt={asset.alt[language]}
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            style={{
              transform: `scale(${zoom})`,
              filter: `brightness(${brightness}%) contrast(${contrast}%)`,
            }}
            className="max-h-[400px] w-auto object-contain transition-transform duration-150"
          />
        )}
      </div>

      {finding && (
        <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">{t.interpretation}</p>
          <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">{finding}</p>
        </div>
      )}
    </div>
  );
}
