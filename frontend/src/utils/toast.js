
import { toast as sonnerToast } from "sonner";

const toast = {
    success: (message, description) =>
        sonnerToast.success(message, {
            description,
        }),

    error: (message, description) =>
        sonnerToast.error(message, {
            description,
        }),

    warning: (message, description) =>
        sonnerToast.warning(message, {
            description,
        }),

    info: (message, description) =>
        sonnerToast.info(message, {
            description,
        }),

    loading: (message) =>
        sonnerToast.loading(message),

    dismiss: (id) =>
        sonnerToast.dismiss(id),

    promise: (promise, messages) =>
        sonnerToast.promise(promise, messages),
};

export default toast;
