import { useState, type ReactNode } from "react";
import { Loader2 } from "lucide-react";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { AcaoDecisao } from "@/types";

interface Props {
  acao: AcaoDecisao;
  enviando: boolean;
  onConfirmar: (justificativa?: string) => void;
  children: ReactNode; // gatilho (botão)
}

/**
 * Confirmação de ação crítica via AlertDialog. Na rejeição, exige uma
 * justificativa antes de habilitar o botão de confirmar.
 */
export function ConfirmarDecisao({ acao, enviando, onConfirmar, children }: Props) {
  const [open, setOpen] = useState(false);
  const [justificativa, setJustificativa] = useState("");
  const ehRejeicao = acao === "rejeitar";

  function confirmar() {
    if (ehRejeicao && justificativa.trim() === "") return;
    onConfirmar(ehRejeicao ? justificativa.trim() : undefined);
    setOpen(false);
    setJustificativa("");
  }

  return (
    <AlertDialog
      open={open}
      onOpenChange={(aberto) => {
        setOpen(aberto);
        if (!aberto) setJustificativa("");
      }}
    >
      <AlertDialogTrigger asChild>{children}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {ehRejeicao ? "Rejeitar solicitação?" : "Aprovar solicitação?"}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {ehRejeicao
              ? "Esta ação altera o status para rejeitada e não pode ser desfeita."
              : "Esta ação altera o status para aprovada e não pode ser desfeita."}
          </AlertDialogDescription>
        </AlertDialogHeader>

        {ehRejeicao && (
          <div className="space-y-2">
            <Label htmlFor="justificativa">
              Justificativa <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="justificativa"
              placeholder="Descreva o motivo da rejeição"
              value={justificativa}
              maxLength={255}
              onChange={(e) => setJustificativa(e.target.value)}
            />
          </div>
        )}

        <AlertDialogFooter>
          <AlertDialogCancel disabled={enviando}>Cancelar</AlertDialogCancel>
          <Button
            variant={ehRejeicao ? "destructive" : "accent"}
            onClick={confirmar}
            disabled={enviando || (ehRejeicao && justificativa.trim() === "")}
          >
            {enviando && <Loader2 className="h-4 w-4 animate-spin" />}
            {ehRejeicao ? "Confirmar rejeição" : "Confirmar aprovação"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
