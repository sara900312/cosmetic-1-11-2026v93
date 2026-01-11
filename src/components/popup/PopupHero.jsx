import { useEffect, useState, useCallback } from 'react';
import { X, ExternalLink } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { supabase } from '@/lib/supabaseClient';
import { parseVideoUrl } from '@/lib/videoUtils';

const animationVariants = {
  fade: {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    exit: { opacity: 0 },
    transition: { duration: 0.5 },
  },
  slide: {
    initial: { opacity: 0, y: 50 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: 50 },
    transition: { duration: 0.5, type: 'spring', stiffness: 100 },
  },
  zoom: {
    initial: { opacity: 0, scale: 0.8 },
    animate: { opacity: 1, scale: 1 },
    exit: { opacity: 0, scale: 0.8 },
    transition: { duration: 0.5, type: 'spring', stiffness: 200 },
  },
  bounce: {
    initial: { opacity: 0, scale: 0.5, y: 100 },
    animate: { opacity: 1, scale: 1, y: 0 },
    exit: { opacity: 0, scale: 0.5 },
    transition: { duration: 0.6, type: 'spring', stiffness: 150, damping: 10 },
  },
};

const VideoPlayer = ({ videoUrl, className }) => {
  const videoInfo = parseVideoUrl(videoUrl);

  if (videoInfo.type === 'youtube' || videoInfo.type === 'vimeo') {
    return (
      <iframe
        src={videoInfo.embedUrl}
        className={cn('w-full h-full object-cover', className)}
        allow="autoplay; fullscreen; picture-in-picture"
        allowFullScreen
        frameBorder="0"
        title="Video popup"
      />
    );
  }

  const isWebM = videoInfo.embedUrl?.toLowerCase().includes('.webm');
  const isMp4 = videoInfo.embedUrl?.toLowerCase().includes('.mp4');
  const isOgg = videoInfo.embedUrl?.toLowerCase().includes('.ogg');

  return (
    <video
      className={cn('w-full h-full object-cover', className)}
      autoPlay
      muted
      loop
      playsInline
      preload="metadata"
      crossOrigin="anonymous"
    >
      {isWebM && (
        <source src={videoInfo.embedUrl} type="video/webm" />
      )}
      {isMp4 && (
        <source src={videoInfo.embedUrl} type="video/mp4" />
      )}
      {isOgg && (
        <source src={videoInfo.embedUrl} type="video/ogg" />
      )}
      {!isWebM && !isMp4 && !isOgg && (
        <source src={videoInfo.embedUrl} />
      )}
      Your browser does not support the video tag.
    </video>
  );
};

export const PopupHero = ({ preview = false, previewData = null }) => {
  const [activePopup, setActivePopup] = useState(null);
  const [isVisible, setIsVisible] = useState(false);
  const [isClosing, setIsClosing] = useState(false);

  const popup = preview ? previewData : activePopup;

  useEffect(() => {
    if (preview) return;

    const fetchActivePopup = async () => {
      try {
        const now = new Date().toISOString();
        const { data, error } = await supabase
          .from('popup_hero')
          .select('*')
          .eq('is_active', true)
          .lte('start_date', now)
          .or(`end_date.is.null,end_date.gte.${now}`)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (error) {
          console.error('Error fetching active popup:', error);
          return;
        }

        if (data) {
          console.log('Active popup found:', data.title);
          setActivePopup(data);
        } else {
          console.log('No active popup found. Check:');
          console.log('- Popup is_active = true');
          console.log('- start_date is in the past');
          console.log('- end_date is in the future or null');
        }
      } catch (error) {
        console.error('Exception fetching popup:', error);
      }
    };

    fetchActivePopup();
  }, [preview]);

  useEffect(() => {
    if (!popup) return;

    if (preview) {
      setIsVisible(true);
      return;
    }

    setIsVisible(true);
  }, [popup, preview]);

  const handleClose = useCallback(() => {
    setIsClosing(true);
    setTimeout(() => {
      setIsVisible(false);
      setIsClosing(false);
    }, 200);
  }, []);

  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Escape') {
      handleClose();
    }
  }, [handleClose]);

  if (!isVisible || !popup) return null;

  const animationType = popup.animation_type || 'fade';
  const animation = animationVariants[animationType] || animationVariants.fade;

  const layoutClasses = {
    rectangle: 'max-w-3xl w-full aspect-[16/9] md:aspect-[21/9]',
    square: 'max-w-md w-full aspect-square',
    fullscreen: 'w-screen h-screen max-w-none rounded-none',
  };

  const positionClasses = {
    center: 'items-center justify-center',
    top: 'items-start justify-center pt-8 md:pt-16',
    bottom: 'items-end justify-center pb-8 md:pb-16',
  };

  const hasVideo = popup.video_url && popup.video_url.trim() !== '';
  const hasImage = popup.image_url && popup.image_url.trim() !== '';

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          className={cn(
            'fixed inset-0 z-50 flex bg-foreground/60 backdrop-blur-sm p-4',
            positionClasses[popup.position]
          )}
          onClick={handleClose}
          onKeyDown={handleKeyDown}
          role="dialog"
          aria-modal="true"
          aria-labelledby="popup-title"
          tabIndex={-1}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
        >
          <motion.div
            className={cn(
              'relative bg-card rounded-2xl overflow-hidden shadow-popup',
              layoutClasses[popup.layout_type]
            )}
            onClick={(e) => e.stopPropagation()}
            initial={animation.initial}
            animate={animation.animate}
            exit={animation.exit}
            transition={animation.transition}
          >
        <Button
          variant="ghost"
          size="icon"
          className="absolute top-3 right-3 z-10 bg-background/80 hover:bg-background backdrop-blur-sm rounded-full h-10 w-10"
          onClick={handleClose}
          aria-label="Close popup"
        >
          <X className="h-5 w-5 text-red-600 hover:text-red-700" />
        </Button>

        {hasVideo && (
          <div className="absolute inset-0">
            <VideoPlayer videoUrl={popup.video_url} />
            <div className="absolute inset-0 bg-gradient-to-t from-foreground/80 via-foreground/40 to-transparent" />
          </div>
        )}

        {!hasVideo && hasImage && (
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url(${popup.image_url})` }}
          >
            <div className="absolute inset-0 bg-gradient-to-t from-foreground/80 via-foreground/40 to-transparent" />
          </div>
        )}

        {!hasVideo && !hasImage && (
          <div className="absolute inset-0 gradient-hero opacity-90" />
        )}

        <div className={cn(
          'relative h-full flex flex-col justify-end p-6 md:p-8',
          popup.layout_type === 'fullscreen' && 'max-w-4xl mx-auto'
        )}>
          <div className="space-y-3">
            <h2
              id="popup-title"
              className={cn(
                'font-display font-bold',
                popup.layout_type === 'fullscreen' ? 'text-3xl md:text-5xl' : 'text-xl md:text-3xl'
              )}
              style={{ color: popup.title_color || '#ffffff' }}
            >
              {popup.title}
            </h2>
            {popup.description && (
              <p
                className={cn(
                  popup.layout_type === 'fullscreen' ? 'text-lg md:text-xl max-w-2xl' : 'text-sm md:text-base'
                )}
                style={{ color: popup.description_color || '#f0f0f0' }}
              >
                {popup.description}
              </p>
            )}
            {popup.link_url && (
              <a
                href={popup.link_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg font-medium hover:opacity-90 transition-opacity mt-2"
                style={{
                  backgroundColor: popup.button_color || '#3b82f6',
                  color: popup.button_text_color || '#ffffff',
                }}
              >
                {popup.cta_text || 'Learn More'}
                <ExternalLink className="h-4 w-4" />
              </a>
            )}
          </div>
        </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
