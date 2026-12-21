import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { CheckIcon, ChevronDownIcon } from "./Icons";

const VIEWPORT_MARGIN = 8;

const normalize = (value) =>
  String(value).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase();

/**
 * Accessible custom dropdown (WAI-ARIA "select-only combobox" pattern) shared by the
 * sort, language and region pickers. Options: { value, label, icon?, hint?, lang? }.
 * With `multiple`, `value` is an array, `onChange` receives the toggled option's value and
 * the menu stays open while choosing.
 */
export default function Listbox({
  options,
  value,
  onChange,
  label,
  showLabel = true,
  renderValue,
  leadingIcon,
  multiple = false,
  className = "",
  menuClassName = "",
}) {
  const id = useId();
  const rootRef = useRef(null);
  const buttonRef = useRef(null);
  const listRef = useRef(null);
  const typeahead = useRef({ text: "", timer: 0 });
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const isSelected = (option) => (multiple ? value.includes(option.value) : option.value === value);
  const selectedIndex = Math.max(0, options.findIndex(isSelected));
  const selected = options[selectedIndex];

  const openMenu = (index = selectedIndex) => {
    setActive(index);
    setOpen(true);
  };

  const closeMenu = (restoreFocus = true) => {
    setOpen(false);
    if (restoreFocus) buttonRef.current?.focus();
  };

  const select = (option) => {
    if (multiple) {
      onChange(option.value);
      return;
    }
    if (option.value !== value) onChange(option.value);
    closeMenu();
  };

  // Keep the menu fully on screen (narrow phones, RTL): measure, then shift horizontally.
  useLayoutEffect(() => {
    const menu = listRef.current;
    if (!open || !menu) return;
    menu.style.translate = "";
    menu.style.maxWidth = `${window.innerWidth - VIEWPORT_MARGIN * 2}px`;
    const rect = menu.getBoundingClientRect();
    let shift = 0;
    if (rect.left < VIEWPORT_MARGIN) shift = VIEWPORT_MARGIN - rect.left;
    else if (rect.right > window.innerWidth - VIEWPORT_MARGIN) shift = window.innerWidth - VIEWPORT_MARGIN - rect.right;
    if (shift) menu.style.translate = `${Math.round(shift)}px 0`;
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    listRef.current?.focus({ preventScroll: true });
    const onPointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) closeMenu(false);
    };
    const onResize = () => closeMenu(false);
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("resize", onResize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (open) listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  useEffect(() => () => clearTimeout(typeahead.current.timer), []);

  // Type a few letters to jump to the first matching option.
  const jumpTo = (char) => {
    const state = typeahead.current;
    clearTimeout(state.timer);
    state.text += normalize(char);
    state.timer = setTimeout(() => (state.text = ""), 600);
    const start = state.text.length === 1 ? active + 1 : active;
    for (let offset = 0; offset < options.length; offset++) {
      const index = (start + offset) % options.length;
      const option = options[index];
      if ([option.label, option.hint].some((text) => text && normalize(text).startsWith(state.text))) {
        setActive(index);
        return;
      }
    }
  };

  const onButtonKeyDown = (event) => {
    if (["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key)) {
      event.preventDefault();
      openMenu(event.key === "ArrowUp" ? Math.max(0, selectedIndex - 1) : selectedIndex);
    }
  };

  const onListKeyDown = (event) => {
    const last = options.length - 1;
    const moves = {
      ArrowDown: () => setActive((i) => Math.min(last, i + 1)),
      ArrowUp: () => setActive((i) => Math.max(0, i - 1)),
      Home: () => setActive(0),
      End: () => setActive(last),
      PageDown: () => setActive((i) => Math.min(last, i + 5)),
      PageUp: () => setActive((i) => Math.max(0, i - 5)),
      Enter: () => select(options[active]),
      Escape: () => closeMenu(),
    };
    if (event.key === " " && !typeahead.current.text) {
      event.preventDefault();
      select(options[active]);
    } else if (moves[event.key]) {
      event.preventDefault();
      moves[event.key]();
    } else if (event.key === "Tab") {
      closeMenu(false);
    } else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      jumpTo(event.key);
    }
  };

  return (
    <div className={`select ${className}`} ref={rootRef} data-open={open || undefined}>
      <button
        ref={buttonRef}
        type="button"
        className="select__trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? `${id}-list` : undefined}
        aria-labelledby={`${id}-label ${id}-value`}
        title={showLabel ? undefined : label}
        onClick={() => (open ? closeMenu() : openMenu())}
        onKeyDown={onButtonKeyDown}
      >
        {leadingIcon && <span className="select__leading">{leadingIcon}</span>}
        <span id={`${id}-label`} className={showLabel ? "select__label" : "visually-hidden"}>
          {label}
        </span>
        <span id={`${id}-value`} className="select__value" lang={selected?.lang}>
          {renderValue ? renderValue(selected) : selected?.label}
        </span>
        <ChevronDownIcon className="select__chevron" size={16} />
      </button>

      {open && (
        <ul
          ref={listRef}
          id={`${id}-list`}
          className={`select__menu ${menuClassName}`}
          role="listbox"
          tabIndex={-1}
          aria-multiselectable={multiple || undefined}
          aria-labelledby={`${id}-label`}
          aria-activedescendant={`${id}-option-${active}`}
          onKeyDown={onListKeyDown}
          onBlur={(event) => {
            if (!rootRef.current?.contains(event.relatedTarget)) closeMenu(false);
          }}
        >
          {options.map((option, index) => {
            const optionSelected = isSelected(option);
            return (
              <li
                key={option.value}
                id={`${id}-option-${index}`}
                data-index={index}
                role="option"
                aria-selected={optionSelected}
                className="select__option"
                data-active={index === active || undefined}
                onPointerMove={() => setActive(index)}
                onClick={() => select(option)}
              >
                {option.icon && <span className="select__option-icon">{option.icon}</span>}
                <span className="select__option-text">
                  <span className="select__option-label" lang={option.lang}>
                    {option.label}
                  </span>
                  {option.hint && <span className="select__option-hint">{option.hint}</span>}
                </span>
                {option.badge != null && <span className="select__badge">{option.badge}</span>}
                {multiple ? (
                  // Reserve the check slot on every row so badges line up.
                  <span className="select__check-slot">
                    {optionSelected && <CheckIcon size={16} className="select__check" />}
                  </span>
                ) : (
                  optionSelected && <CheckIcon size={16} className="select__check" />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
