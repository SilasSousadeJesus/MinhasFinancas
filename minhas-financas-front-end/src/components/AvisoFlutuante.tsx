"use client";

import { useEffect } from "react";
import { X } from "lucide-react";

const DURACAO_MS = 8000;

interface AvisoFlutuanteProps {
  /** Um objeto novo reinicia o tempo de exibição. */
  aviso: { texto: string } | null;
  aoFechar: () => void;
  aoDesfazer?: () => void;
  ocupado?: boolean;
}

/** Confirma uma ação no rodapé da tela e, quando possível, permite desfazer. */
export function AvisoFlutuante({ aviso, aoFechar, aoDesfazer, ocupado }: AvisoFlutuanteProps) {
  useEffect(() => {
    if (!aviso) {
      return;
    }

    const temporizador = setTimeout(aoFechar, DURACAO_MS);
    return () => clearTimeout(temporizador);
    // `aoFechar` muda a cada renderização e não deve reiniciar o tempo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aviso]);

  return (
    <div role="status" className="pointer-events-none fixed inset-x-4 bottom-6 z-40 flex justify-center">
      {aviso ? (
        <div className="pointer-events-auto flex min-w-0 items-center gap-4 rounded-md bg-profundo py-2.5 pl-5 pr-3 text-sobre-profundo shadow-lg">
          <span className="min-w-0 break-words">{aviso.texto}</span>
          {aoDesfazer ? (
            <button
              type="button"
              className="min-h-10 rounded-md bg-white/15 px-3 font-semibold hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sol"
              disabled={ocupado}
              onClick={aoDesfazer}
            >
              Desfazer
            </button>
          ) : (
            <button
              type="button"
              aria-label="Fechar aviso"
              className="grid h-10 w-10 place-items-center rounded-md hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sol"
              onClick={aoFechar}
            >
              <X className="h-5 w-5" aria-hidden />
            </button>
          )}
        </div>
      ) : null}
    </div>
  );
}
