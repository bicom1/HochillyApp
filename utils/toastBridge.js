let showToastFn = null;

export const registerToast = (fn) => {
  showToastFn = fn;
};

export const unregisterToast = () => {
  showToastFn = null;
};

export const showToast = (message, type = "success") => {
  if (showToastFn) {
    showToastFn(message, type);
  }
};
