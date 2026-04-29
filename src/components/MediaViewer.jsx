import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import {
    ArrowsClockwise,
    ArrowsOutSimple,
    DownloadSimple,
    LinkSimple,
    Minus,
    Plus,
    SpeakerHigh,
    X
} from 'phosphor-react';

const IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'jfif', 'png', 'webp', 'svg', 'gif', 'avif'];
const VIDEO_EXTENSIONS = ['mp4', 'mov', 'webm', 'm4v'];
const AUDIO_EXTENSIONS = ['mp3', 'wav', 'ogg', 'm4a', 'aac'];
const VIDEO_FALLBACK_SRC = '/lesson-media/lesson2_nile_delta.webm';

const decodeAndEncodeUri = (value = '') => {
    if (!value) return '';
    try {
        return encodeURI(decodeURI(value));
    } catch {
        return value;
    }
};

const normalizeMediaPath = (rawPath = '') => {
    const cleaned = String(rawPath || '').trim().replace(/\\/g, '/');
    if (!cleaned) return '';

    if (/^https?:\/\//i.test(cleaned)) {
        try {
            const url = new URL(cleaned);
            url.pathname = decodeAndEncodeUri(url.pathname);
            return url.toString();
        } catch {
            return cleaned;
        }
    }

    const withSlash = cleaned.startsWith('/') ? cleaned : `/${cleaned}`;
    return decodeAndEncodeUri(withSlash);
};

const extensionFromPath = (path = '') => {
    const normalized = String(path || '').trim();
    if (!normalized) return '';
    const withoutQuery = normalized.split('?')[0].split('#')[0];
    const lastDot = withoutQuery.lastIndexOf('.');
    if (lastDot < 0) return '';
    return withoutQuery.slice(lastDot + 1).toLowerCase();
};

const inferType = (item) => {
    const explicitType = String(item?.type || '').toLowerCase();
    if (['video', 'image', 'audio', 'pdf', 'pptx'].includes(explicitType)) return explicitType;

    const explicitExtension = String(item?.extension || '').toLowerCase();
    const byExtension = explicitExtension || extensionFromPath(item?.path || '');
    if (IMAGE_EXTENSIONS.includes(byExtension)) return 'image';
    if (VIDEO_EXTENSIONS.includes(byExtension)) return 'video';
    if (AUDIO_EXTENSIONS.includes(byExtension)) return 'audio';
    if (byExtension === 'pdf') return 'pdf';
    if (byExtension === 'pptx') return 'pptx';
    return 'file';
};

const splitDescription = (description = '') => {
    const raw = String(description || '').trim();
    if (!raw) return [];

    const normalized = raw
        .replace(/\r\n/g, '\n')
        .replace(/[\u2022\u25AA\u25CF\u25E6]/g, '\n')
        .replace(/\s{2,}/g, '\n');

    const lineParts = normalized
        .split(/\n+/)
        .map((part) => part.replace(/\s+/g, ' ').trim())
        .filter((part) => part.length > 2);

    if (lineParts.length > 1) return lineParts;

    const sentenceParts = raw
        .replace(/\s+/g, ' ')
        .split(/(?<=[.!\u061F\u060C\u061B])\s+/)
        .map((part) => part.trim())
        .filter((part) => part.length > 2);

    return sentenceParts.length > 1 ? sentenceParts : [];
};

export default function MediaViewer({ item, onClose }) {
    const [portalTarget, setPortalTarget] = useState(null);
    const [zoom, setZoom] = useState(1);
    const [mediaError, setMediaError] = useState('');

    useEffect(() => {
        if (typeof document === 'undefined') return;
        setPortalTarget(document.body);
    }, []);

    const normalizedItem = useMemo(() => {
        if (!item) return null;
        const path = normalizeMediaPath(item.path || item.url || '');
        const type = inferType({ ...item, path });
        return {
            ...item,
            path,
            type,
            title: item.title || 'محتوى تعليمي',
            description: item.description || ''
        };
    }, [item]);

    const descriptionParts = useMemo(
        () => splitDescription(normalizedItem?.description || ''),
        [normalizedItem?.description]
    );

    const officeEmbedUrl = useMemo(() => {
        if (!normalizedItem || normalizedItem.type !== 'pptx' || !normalizedItem.path || typeof window === 'undefined') {
            return null;
        }
        try {
            const absoluteFileUrl = new URL(normalizedItem.path, window.location.href).href;
            return `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(absoluteFileUrl)}`;
        } catch {
            return null;
        }
    }, [normalizedItem]);

    useEffect(() => {
        setZoom(1);
        setMediaError('');
    }, [normalizedItem?.path, normalizedItem?.type]);

    useEffect(() => {
        if (!portalTarget || typeof document === 'undefined' || typeof window === 'undefined') return undefined;
        const previousOverflow = document.body.style.overflow;

        const onEscape = (event) => {
            if (event.key === 'Escape') onClose?.();
        };

        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', onEscape);
        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener('keydown', onEscape);
        };
    }, [portalTarget, onClose]);

    if (!normalizedItem || !portalTarget) return null;

    const isVideo = normalizedItem.type === 'video';
    const isImage = normalizedItem.type === 'image';
    const isAudio = normalizedItem.type === 'audio';
    const isPdf = normalizedItem.type === 'pdf';
    const isPptx = normalizedItem.type === 'pptx';
    const isRemote = /^https?:\/\//i.test(normalizedItem.path || '');
    const hasAttribution = normalizedItem.source || normalizedItem.author || normalizedItem.license || normalizedItem.sourceUrl;

    const canPreview = isVideo || isImage || isAudio || isPdf || isPptx;
    const canDownload = Boolean(normalizedItem.path);

    const zoomIn = () => setZoom((value) => Math.min(3, Number((value + 0.25).toFixed(2))));
    const zoomOut = () => setZoom((value) => Math.max(1, Number((value - 0.25).toFixed(2))));
    const resetZoom = () => setZoom(1);

    const typeLabel = isVideo
        ? 'فيديو'
        : isImage
            ? 'صورة'
            : isAudio
                ? 'صوت'
                : isPptx
                    ? 'عرض'
                    : isPdf
                        ? 'ملف PDF'
                        : 'ملف';

    const modal = (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[14000] bg-slate-950/85 backdrop-blur-md p-3 sm:p-5"
            onClick={onClose}
            role="dialog"
            aria-modal="true"
            aria-label={normalizedItem.title}
        >
            <motion.div
                initial={{ y: 28, opacity: 0.85, scale: 0.97 }}
                animate={{ y: 0, opacity: 1, scale: 1 }}
                exit={{ y: 24, opacity: 0, scale: 0.97 }}
                transition={{ type: 'spring', stiffness: 240, damping: 24 }}
                className="relative mx-auto h-full w-full max-w-6xl overflow-hidden rounded-[30px] border border-white/30 bg-gradient-to-br from-white via-[#F4FAFF] to-[#FFF4FB] shadow-[0_25px_80px_rgba(2,6,23,0.45)]"
                onClick={(event) => event.stopPropagation()}
            >
                <div className="pointer-events-none absolute inset-0">
                    <motion.span
                        animate={{ y: [0, -16, 0], x: [0, 12, 0] }}
                        transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
                        className="absolute -left-16 -top-14 h-44 w-44 rounded-full bg-pink-200/40 blur-3xl"
                    />
                    <motion.span
                        animate={{ y: [0, 18, 0], x: [0, -14, 0] }}
                        transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
                        className="absolute -bottom-20 -right-14 h-52 w-52 rounded-full bg-cyan-200/45 blur-3xl"
                    />
                </div>

                <header className="relative z-10 flex items-center justify-between gap-3 border-b border-sky-100/80 bg-white/80 px-4 py-3 sm:px-6 sm:py-4">
                    <button
                        type="button"
                        className="rounded-full border border-slate-200 bg-white p-2 text-slate-700 transition hover:bg-slate-100"
                        onClick={onClose}
                        aria-label="إغلاق العرض"
                    >
                        <X size={24} weight="bold" />
                    </button>

                    <div className="min-w-0 text-right">
                        <div className="flex items-center justify-end gap-2 text-xs font-black text-slate-600">
                            <span className="rounded-full border border-sky-100 bg-sky-50 px-2.5 py-1">
                                {typeLabel}
                            </span>
                        </div>
                        <h3 className="mt-1 line-clamp-1 text-lg font-black text-slate-800 sm:text-2xl">
                            {normalizedItem.title}
                        </h3>
                    </div>
                </header>

                <div className="relative z-10 grid h-[calc(100%-71px)] grid-cols-1 xl:grid-cols-[1fr_330px]">
                    <div className="flex min-h-[320px] items-center justify-center bg-gradient-to-b from-slate-100 to-slate-200/60 p-3 sm:p-5">
                        <div className="relative h-full w-full overflow-hidden rounded-3xl border border-white/70 bg-slate-950 shadow-inner">
                            {isImage && (
                                <div className="absolute left-3 top-3 z-20 flex items-center gap-2 rounded-full border border-white/20 bg-slate-900/70 px-2 py-1 text-white">
                                    <span className="text-[11px] font-black">{Math.round(zoom * 100)}%</span>
                                    <button type="button" onClick={zoomIn} className="rounded-full p-1 hover:bg-white/15" aria-label="تكبير">
                                        <Plus size={16} weight="bold" />
                                    </button>
                                    <button type="button" onClick={resetZoom} className="rounded-full p-1 hover:bg-white/15" aria-label="إعادة التكبير">
                                        <ArrowsClockwise size={16} weight="bold" />
                                    </button>
                                    <button type="button" onClick={zoomOut} className="rounded-full p-1 hover:bg-white/15" aria-label="تصغير">
                                        <Minus size={16} weight="bold" />
                                    </button>
                                </div>
                            )}

                            {mediaError ? (
                                <div className="flex h-full w-full flex-col items-center justify-center gap-4 p-6 text-center text-white">
                                    <p className="text-xl font-black">تعذر تحميل الملف هنا</p>
                                    <p className="max-w-md text-sm font-bold text-white/80">{mediaError}</p>
                                    {normalizedItem.path && (
                                        <a
                                            href={normalizedItem.path}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2 text-sm font-black text-slate-800"
                                        >
                                            <ArrowsOutSimple size={16} weight="bold" />
                                            افتحه في نافذة جديدة
                                        </a>
                                    )}
                                </div>
                            ) : (
                                <>
                                    {isVideo && (
                                        <video
                                            controls
                                            autoPlay
                                            muted
                                            playsInline
                                            preload="auto"
                                            className="h-full w-full bg-black object-contain"
                                            src={normalizedItem.path}
                                            onCanPlay={(event) => {
                                                const player = event.currentTarget;
                                                player.play().catch(() => {
                                                    // قد يمنع المتصفح التشغيل التلقائي قبل أي تفاعل
                                                });
                                            }}
                                            onError={(event) => {
                                                const player = event.currentTarget;
                                                const currentSrc = player.currentSrc || player.src || '';
                                                if (player.dataset.fallbackApplied === 'true' || currentSrc.includes(VIDEO_FALLBACK_SRC)) {
                                                    setMediaError('قد يكون نوع الفيديو غير مدعوم على هذا الجهاز.');
                                                    return;
                                                }
                                                player.dataset.fallbackApplied = 'true';
                                                player.src = VIDEO_FALLBACK_SRC;
                                                player.load();
                                                player.play().catch(() => {
                                                    // fallback autoplay may still be blocked by browser policy
                                                });
                                            }}
                                        >
                                            متصفحك لا يدعم تشغيل الفيديو.
                                        </video>
                                    )}

                                    {isImage && (
                                        <div className="h-full w-full overflow-auto bg-slate-950 p-4">
                                            <img
                                                src={normalizedItem.path}
                                                alt={normalizedItem.title}
                                                className="mx-auto max-h-full max-w-full origin-center rounded-2xl object-contain shadow-2xl transition-transform duration-200"
                                                style={{ transform: `scale(${zoom})` }}
                                                onError={() => setMediaError('الصورة غير متاحة أو مسارها غير صحيح.')}
                                            />
                                        </div>
                                    )}

                                    {isAudio && (
                                        <div className="flex h-full w-full flex-col items-center justify-center gap-5 bg-gradient-to-br from-indigo-700 via-violet-700 to-fuchsia-700 p-6 text-white">
                                            <div className="rounded-full bg-white/20 p-4">
                                                <SpeakerHigh size={44} weight="fill" />
                                            </div>
                                            <p className="text-center text-lg font-black">اسمع الشرح بصوت واضح</p>
                                            <audio
                                                controls
                                                className="w-full max-w-xl"
                                                src={normalizedItem.path}
                                                onError={() => setMediaError('تعذر تشغيل الملف الصوتي.')}
                                            >
                                                متصفحك لا يدعم تشغيل الصوت.
                                            </audio>
                                        </div>
                                    )}

                                    {isPdf && (
                                        <iframe
                                            title={normalizedItem.title || 'PDF'}
                                            src={normalizedItem.path}
                                            className="h-full w-full bg-white"
                                        />
                                    )}

                                    {isPptx && (
                                        officeEmbedUrl ? (
                                            <iframe
                                                title={normalizedItem.title || 'PowerPoint'}
                                                src={officeEmbedUrl}
                                                className="h-full w-full bg-white"
                                                allowFullScreen
                                            />
                                        ) : (
                                            <div className="flex h-full w-full flex-col items-center justify-center gap-4 p-6 text-center text-white">
                                                <p className="text-xl font-black">لا يمكن عرض PowerPoint داخل المتصفح مباشرة.</p>
                                                <p className="text-sm font-bold text-white/75">افتح الملف في نافذة جديدة أو قم بتحميله.</p>
                                            </div>
                                        )
                                    )}

                                    {!canPreview && (
                                        <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-6 text-center text-white">
                                            <p className="text-xl font-black">هذا النوع من الملفات يحتاج فتحًا خارجيًا.</p>
                                            <p className="text-sm font-bold text-white/75">استخدم زر "فتح الملف" من الأسفل.</p>
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                    </div>

                    <aside className="flex h-full flex-col border-t border-slate-200/80 bg-white/90 p-4 text-right xl:border-r xl:border-t-0 xl:p-5">
                        <div className="rounded-3xl border border-pink-100 bg-gradient-to-br from-pink-50 to-yellow-50 p-4">
                            <h4 className="text-sm font-black text-pink-700">شرح سريع</h4>
                            {descriptionParts.length > 0 ? (
                                <ul className="mt-2 space-y-2 text-sm font-bold text-slate-700">
                                    {descriptionParts.slice(0, 5).map((part, index) => (
                                        <li key={index} className="flex items-start justify-end gap-2">
                                            <span>{part}</span>
                                            <span className="mt-1 h-1.5 w-1.5 rounded-full bg-pink-500" />
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="mt-2 text-sm font-bold text-slate-700">
                                    {normalizedItem.description || 'محتوى تعليمي تفاعلي يساعد الطفل يفهم الدرس بشكل ممتع.'}
                                </p>
                            )}
                        </div>

                        {hasAttribution && (
                            <div className="mt-3 rounded-2xl border border-slate-200 bg-slate-50 p-3 text-[12px] text-slate-600">
                                <p className="font-black text-slate-700">المصدر</p>
                                <div className="mt-1 space-y-1 font-semibold">
                                    {normalizedItem.sourceUrl ? (
                                        <a
                                            href={normalizedItem.sourceUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-indigo-600 underline"
                                        >
                                            {normalizedItem.source || 'رابط المصدر'}
                                        </a>
                                    ) : normalizedItem.source ? (
                                        <p>{normalizedItem.source}</p>
                                    ) : null}
                                    {normalizedItem.author && <p>المؤلف: {normalizedItem.author}</p>}
                                    {normalizedItem.license && <p>الترخيص: {normalizedItem.license}</p>}
                                </div>
                            </div>
                        )}

                        <div className="mt-auto grid grid-cols-1 gap-2 pt-4">
                            {canDownload && (
                                <a
                                    href={normalizedItem.path}
                                    {...(!isRemote ? { download: true } : { target: '_blank', rel: 'noopener noreferrer' })}
                                    className="inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-sm font-black text-white transition hover:bg-slate-800"
                                >
                                    <DownloadSimple size={18} weight="bold" />
                                    {isRemote ? 'فتح المصدر' : 'تحميل الملف'}
                                </a>
                            )}
                            {normalizedItem.path && (
                                <a
                                    href={normalizedItem.path}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm font-black text-slate-700 transition hover:bg-slate-50"
                                >
                                    <LinkSimple size={18} weight="bold" />
                                    فتح الملف
                                </a>
                            )}
                            <button
                                type="button"
                                onClick={onClose}
                                className="rounded-2xl bg-gradient-to-r from-fuchsia-500 to-indigo-500 px-4 py-3 text-sm font-black text-white shadow-lg shadow-fuchsia-200/70 transition hover:brightness-110"
                            >
                                إغلاق
                            </button>
                        </div>
                    </aside>
                </div>
            </motion.div>
        </motion.div>
    );

    return createPortal(modal, portalTarget);
}
