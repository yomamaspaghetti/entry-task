import React from 'react';

/** Wrap button and menu in `containerProps`; a press keeps focus, or Safari closes the menu. */
export function useMenu() {
  const [open, setOpen] = React.useState<boolean>(false);
  const buttonRef = React.useRef<HTMLButtonElement>(null);

  function closeOnEscape(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape' && open) {
      setOpen(false);
      buttonRef.current?.focus();
    }
  }

  function closeWhenFocusLeaves(event: React.FocusEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setOpen(false);
    }
  }

  function keepFocus(event: React.MouseEvent<HTMLDivElement>) {
    event.preventDefault();
  }

  return {
    open,
    setOpen,
    buttonRef,
    containerProps: {
      onKeyDown: closeOnEscape,
      onBlur: closeWhenFocusLeaves,
      onMouseDown: keepFocus,
    },
  };
}
