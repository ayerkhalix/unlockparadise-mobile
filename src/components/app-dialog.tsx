import {
  createContext,
  use,
  useCallback,
  useState,
  type PropsWithChildren,
} from "react";
import { ChoiceDialog } from "./choice-dialog";

type Button = {
  text: string;
  style?: "default" | "cancel" | "destructive";
  onPress?: () => void;
};
type Dialog = {
  title: string;
  message?: string;
  buttons: Button[];
  compact?: boolean;
};
type ShowDialog = (
  title: string,
  message?: string,
  buttons?: Button[],
  compact?: boolean,
) => void;
const DialogContext = createContext<ShowDialog | null>(null);

export function AppDialogProvider({ children }: PropsWithChildren) {
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const show = useCallback<ShowDialog>(
    (title, message, buttons = [{ text: "OK" }], compact) => {
      setDialog({ title, message, buttons, compact });
    },
    [],
  );
  return (
    <DialogContext value={show}>
      {children}
      {dialog && (
        <ChoiceDialog
          title={dialog.title}
          message={dialog.message}
          compact={dialog.compact}
          onClose={() => setDialog(null)}
          options={dialog.buttons.map((button) => ({
            label: button.text,
            tone:
              button.style === "destructive" || button.style === "cancel"
                ? button.style
                : "primary",
            onPress: button.onPress,
          }))}
        />
      )}
    </DialogContext>
  );
}

export function useAppDialog() {
  const show = use(DialogContext);
  if (!show) throw new Error("AppDialogProvider is required.");
  return show;
}
