import { useEffect, useRef, useState } from "react";

// No celular, o player do Google Drive sai cortado em quadros baixos e desarruma os controles
// (barra de tempo no topo, pausa cortada) quando tem menos de ~840px de largura.
const MOBILE_PLAYER_WIDTH = 860;
const SMALL_BOX_WIDTH = 640;
// Momentos (ms após carregar) em que pedimos ao Drive para medir o próprio tamanho de novo.
const REMEASURE_AT = [300, 1500, 4000];

interface DriveEmbedFrameProps {
  src: string;
  title: string;
  onLoad: (e: React.SyntheticEvent<HTMLIFrameElement>) => void;
}

/**
 * Iframe do Google Drive que sempre ocupa o quadro inteiro.
 * No celular, ele é montado maior (na mesma proporção) e reduzido para caber.
 * No computador a escala é 1, ou seja, um iframe normal.
 */
const DriveEmbedFrame = ({ src, title, onLoad }: DriveEmbedFrameProps) => {
  const boxRef = useRef<HTMLDivElement>(null);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [box, setBox] = useState({ width: 0, height: 0 });
  const [nudge, setNudge] = useState(0);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const measure = () => setBox({ width: el.clientWidth, height: el.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => () => timersRef.current.forEach(clearTimeout), []);

  const ready = box.width > 0 && box.height > 0;
  const isMobile = window.matchMedia("(pointer: coarse)").matches || box.width < SMALL_BOX_WIDTH;
  const factor = ready && isMobile ? Math.max(1, MOBILE_PLAYER_WIDTH / box.width) : 1;
  const scaled = factor > 1;

  const handleLoad = (e: React.SyntheticEvent<HTMLIFrameElement>) => {
    onLoad(e);
    timersRef.current.forEach(clearTimeout);
    timersRef.current = REMEASURE_AT.flatMap((ms) => [
      setTimeout(() => setNudge(1), ms),
      setTimeout(() => setNudge(0), ms + 150),
    ]);
  };

  return (
    <div ref={boxRef} className="absolute inset-0 overflow-hidden">
      {ready && (
        <iframe
          src={src}
          title={title}
          className="drive-frame absolute top-0 left-0 max-w-none"
          style={{
            border: "none",
            width: scaled ? `${Math.round(box.width * factor)}px` : "100%",
            height: scaled ? `${Math.round(box.height * factor) + nudge}px` : "100%",
            transform: scaled ? `scale(${1 / factor})` : undefined,
            transformOrigin: "top left",
          }}
          allow="autoplay; fullscreen; encrypted-media; accelerometer; gyroscope; picture-in-picture"
          allowFullScreen
          loading="eager"
          referrerPolicy="no-referrer-when-downgrade"
          onLoad={handleLoad}
        />
      )}
    </div>
  );
};

export default DriveEmbedFrame;
