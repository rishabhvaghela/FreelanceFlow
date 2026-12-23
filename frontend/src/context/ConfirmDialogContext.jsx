
import {
    createContext,
    useCallback,
    useContext,
    useState,
} from "react";
import { AlertTriangle, Info, X } from "lucide-react";

const ConfirmDialogContext = createContext(null);

export function ConfirmDialogProvider({ children }) {
    const [dialog, setDialog] = useState(null);

    const confirm = useCallback((options = {}) => {
        return new Promise((resolve) => {
            setDialog({
                title: options.title || "Are you sure?",
                message: options.message || "Please confirm this action.",
                confirmText: options.confirmText || "Confirm",
                cancelText: options.cancelText || "Cancel",
                variant: options.variant || "danger",
                resolve,
            });
        });
    }, []);

    const closeDialog = (result) => {
        if (!dialog) return;

        dialog.resolve(result);
        setDialog(null);
    };

    const isDanger = dialog?.variant === "danger";

    return (
        <ConfirmDialogContext.Provider value={{ confirm }}>
            {children}

            {dialog && (
                <div
                    className="fixed inset-0 z-[200] flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
                    onClick={() => closeDialog(false)}
                >
                    <div
                        role="alertdialog"
                        aria-modal="true"
                        aria-labelledby="confirm-dialog-title"
                        aria-describedby="confirm-dialog-message"
                        className="w-full max-w-md border p-6 shadow-2xl"
                        style={{
                            background: "var(--surface)",
                            borderColor: "var(--border)",
                            color: "var(--text)",
                            boxShadow: "0 20px 80px rgba(0,0,0,0.35)",
                        }}
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="mb-5 flex items-start justify-between">
                            <div
                                className="flex h-11 w-11 items-center justify-center border"
                                style={{
                                    color: isDanger ? "#f87171" : "var(--accent)",
                                    borderColor: isDanger
                                        ? "rgba(248,113,113,0.25)"
                                        : "var(--border)",
                                    background: isDanger
                                        ? "rgba(248,113,113,0.08)"
                                        : "var(--accent-soft)",
                                }}
                            >
                                {isDanger ? (
                                    <AlertTriangle size={21} />
                                ) : (
                                    <Info size={21} />
                                )}
                            </div>

                            <button
                                type="button"
                                onClick={() => closeDialog(false)}
                                className="p-1 transition-opacity hover:opacity-60"
                                style={{ color: "var(--muted)" }}
                                aria-label="Close dialog"
                            >
                                <X size={19} />
                            </button>
                        </div>

                        <h2
                            id="confirm-dialog-title"
                            className="text-lg font-semibold"
                        >
                            {dialog.title}
                        </h2>

                        <p
                            id="confirm-dialog-message"
                            className="mt-2 text-sm leading-6"
                            style={{ color: "var(--muted)" }}
                        >
                            {dialog.message}
                        </p>

                        <div className="mt-7 flex justify-end gap-3">
                            <button
                                type="button"
                                onClick={() => closeDialog(false)}
                                className="border px-4 py-2.5 text-sm font-medium transition-colors hover:opacity-75"
                                style={{
                                    color: "var(--text)",
                                    borderColor: "var(--border)",
                                }}
                            >
                                {dialog.cancelText}
                            </button>

                            <button
                                type="button"
                                onClick={() => closeDialog(true)}
                                className="px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-85"
                                style={{
                                    background: isDanger ? "#dc2626" : "var(--accent)",
                                }}
                            >
                                {dialog.confirmText}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </ConfirmDialogContext.Provider>
    );
}

export function useConfirmDialog() {
    const context = useContext(ConfirmDialogContext);

    if (!context) {
        throw new Error(
            "useConfirmDialog must be used inside ConfirmDialogProvider"
        );
    }

    return context;
}
